import type { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { bearer, buildWorld, createTestApp, http, type World } from './helpers.js';

describe('Monitoring, alerts & dashboard (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let w: World;
  const devops = () => bearer(w.tokens.devopsA);

  const setProfile = (profile: string) =>
    http(app).patch(`/api/servers/${w.serverA}`).set(devops()).send({ simulationProfile: profile }).expect(200);
  const sample = () => http(app).post(`/api/monitoring/servers/${w.serverA}/sample`).set(devops()).expect(200);
  const alerts = (query = '') => http(app).get(`/api/alerts?serverId=${w.serverA}${query}`).set(devops()).expect(200);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    w = await buildWorld(app);
    // project-wide rules (deterministic against the simulation profiles)
    for (const rule of [
      { name: 'High CPU', metric: 'CPU_USAGE', comparison: 'GT', threshold: 80, severity: 'WARNING' },
      { name: 'Server unreachable', metric: 'AVAILABILITY', comparison: 'LT', threshold: 50, severity: 'CRITICAL' },
    ]) {
      await http(app).post('/api/alert-rules').set(devops()).send({ ...rule, projectId: w.projectA }).expect(201);
    }
  });
  afterAll(() => app.close());

  it('a healthy sample is persisted with its source and raises no alert', async () => {
    const res = await sample();
    expect(res.body).toMatchObject({ sampled: true, serverStatus: 'HEALTHY', metric: { source: 'SIMULATED', isAvailable: true } });
    expect(await prisma.metric.count({ where: { serverId: w.serverA } })).toBe(1);
    expect((await alerts()).body.meta.total).toBe(0);
  });

  it('a threshold breach opens ONE alert, repeated samples do not duplicate it', async () => {
    await setProfile('HIGH_CPU');
    await sample();
    await sample();
    await sample();
    const open = await alerts('&status=OPEN');
    expect(open.body.meta.total).toBe(1);
    expect(open.body.items[0]).toMatchObject({ severity: 'WARNING', rule: { name: 'High CPU' } });
    expect(open.body.items[0].value).toBeGreaterThan(80);
    const server = await http(app).get(`/api/servers/${w.serverA}`).set(devops()).expect(200);
    expect(server.body.status).toBe('WARNING');
    expect(server.body.latestMetric.cpuUsage).toBeGreaterThan(80);
  });

  it('acknowledging then recovery resolves the alert automatically; the server returns to HEALTHY', async () => {
    const [alert] = (await alerts('&status=OPEN')).body.items;
    const ack = await http(app).post(`/api/alerts/${alert.id}/acknowledge`).set(devops()).expect(200);
    expect(ack.body).toMatchObject({ status: 'ACKNOWLEDGED', acknowledgedBy: { id: w.users.devopsA } });
    await http(app).post(`/api/alerts/${alert.id}/acknowledge`).set(devops()).expect(409);
    await setProfile('NORMAL');
    const res = await sample();
    expect(res.body.serverStatus).toBe('HEALTHY');
    const after = await http(app).get(`/api/alerts/${alert.id}`).set(devops()).expect(200);
    expect(after.body.status).toBe('RESOLVED');
    expect(after.body.resolvedAt).not.toBeNull();
    await http(app).post(`/api/alerts/${alert.id}/resolve`).set(devops()).expect(409);
  });

  it('an unreachable server becomes OFFLINE, raises a CRITICAL alert and opens an incident once', async () => {
    await setProfile('DOWN');
    await sample();
    await sample();
    const res = await sample();
    expect(res.body.serverStatus).toBe('OFFLINE');
    const open = await alerts('&status=OPEN');
    expect(open.body.items).toHaveLength(1);
    expect(open.body.items[0]).toMatchObject({ severity: 'CRITICAL', rule: { name: 'Server unreachable' } });
    expect(open.body.items[0].incidentId).not.toBeNull();
    const incidents = await http(app).get(`/api/incidents?serverId=${w.serverA}&status=OPEN&severity=CRITICAL`).set(devops()).expect(200);
    expect(incidents.body.meta.total).toBe(1);
    expect(incidents.body.items[0]._count.alerts).toBe(1);
  });

  it('disabling a rule closes its open alerts on the next sample', async () => {
    const rules = await http(app).get(`/api/alert-rules?projectId=${w.projectA}&metric=AVAILABILITY`).set(devops()).expect(200);
    await http(app).patch(`/api/alert-rules/${rules.body.items[0].id}`).set(devops()).send({ enabled: false }).expect(200);
    await sample();
    expect((await alerts('&status=OPEN')).body.meta.total).toBe(0);
  });

  it('serves history, latest values and availability from persisted data', async () => {
    const history = await http(app).get(`/api/monitoring/servers/${w.serverA}/metrics?range=1h&points=10`).set(devops()).expect(200);
    expect(history.body).toMatchObject({ source: 'SIMULATED', range: '1h' });
    expect(history.body.points.length).toBeGreaterThan(0);
    expect(history.body.points[0]).toEqual(expect.objectContaining({ cpu: expect.any(Number), availability: expect.any(Number) }));
    await http(app).get(`/api/monitoring/servers/${w.serverA}/metrics?range=99y`).set(devops()).expect(422);
    const latest = await http(app).get(`/api/monitoring/servers/${w.serverA}/latest`).set(devops()).expect(200);
    expect(latest.body.availability24h).toBeGreaterThan(0);
    expect(latest.body.availability24h).toBeLessThan(100); // some samples were taken while DOWN
    const overview = await http(app).get('/api/monitoring/overview').set(bearer(w.tokens.viewerA)).expect(200);
    expect(overview.body).toHaveLength(1);
  });

  it('servers in MAINTENANCE are not sampled', async () => {
    await http(app).patch(`/api/servers/${w.serverA}`).set(devops()).send({ status: 'MAINTENANCE' }).expect(200);
    const before = await prisma.metric.count({ where: { serverId: w.serverA } });
    const res = await sample();
    expect(res.body.sampled).toBe(false);
    expect(await prisma.metric.count({ where: { serverId: w.serverA } })).toBe(before);
  });

  it('alert rule validation: threshold range and server must belong to the project', async () => {
    const rule = { name: 'Bad', projectId: w.projectA, metric: 'CPU_USAGE', threshold: 150 };
    await http(app).post('/api/alert-rules').set(devops()).send(rule).expect(422);
    await http(app).post('/api/alert-rules').set(devops()).send({ ...rule, threshold: 50, serverId: w.serverB }).expect(400);
  });

  it('dashboard figures match the database and respect tenant scope', async () => {
    await http(app).patch(`/api/servers/${w.serverA}`).set(devops()).send({ status: 'HEALTHY', simulationProfile: 'HIGH_CPU' }).expect(200);
    await sample();
    const a = await http(app).get('/api/dashboard/summary?range=24h').set(devops()).expect(200);
    expect(a.body).toMatchObject({
      projects: { total: 1, active: 1 },
      servers: { total: 1, warning: 1, healthy: 0 },
      applications: { total: 1, running: 1 },
      alerts: { active: 1, bySeverity: { WARNING: 1, CRITICAL: 0 }, affectedServers: 1 },
      metricsSource: 'SIMULATED',
    });
    expect(a.body.availability).toBeGreaterThan(0);
    const adminAll = await http(app).get('/api/dashboard/summary').set(bearer(w.tokens.admin)).expect(200);
    expect(adminAll.body.servers.total).toBe(2);
    expect(adminAll.body.projects.total).toBe(2);
    const filtered = await http(app).get(`/api/dashboard/summary?projectId=${w.projectB}`).set(bearer(w.tokens.admin)).expect(200);
    expect(filtered.body.servers.total).toBe(1);
    const viewerB = await http(app).get('/api/dashboard/summary').set(bearer(w.tokens.viewerB)).expect(200);
    expect(viewerB.body.servers.total).toBe(1);
    expect(viewerB.body.alerts.active).toBe(0);
    const trends = await http(app).get('/api/dashboard/trends?range=1h').set(devops()).expect(200);
    expect(trends.body.points.length).toBeGreaterThan(0);
    const fleet = await http(app).get('/api/dashboard/fleet?range=1h').set(devops()).expect(200);
    expect(fleet.body.servers).toHaveLength(1);
    expect(fleet.body.servers[0]).toMatchObject({ serverId: w.serverA, status: 'WARNING' });
    expect(fleet.body.servers[0].strip.length).toBeGreaterThan(0);
    const activity = await http(app).get('/api/dashboard/activity?limit=5').set(devops()).expect(200);
    expect(activity.body.length).toBeGreaterThan(0);
    expect(activity.body.every((x: { projectId: string }) => x.projectId === w.projectA)).toBe(true);
  });

  it('dashboard answers sensibly when there is no data at all', async () => {
    await prisma.metric.deleteMany();
    const res = await http(app).get('/api/dashboard/summary').set(bearer(w.tokens.viewerB)).expect(200);
    expect(res.body).toMatchObject({ availability: null, avgCpu: null, avgMemory: null });
    const trends = await http(app).get('/api/dashboard/trends').set(bearer(w.tokens.viewerB)).expect(200);
    expect(trends.body.points).toEqual([]);
  });
});
