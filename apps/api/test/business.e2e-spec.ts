import type { INestApplication } from '@nestjs/common';
import { bearer, buildWorld, createTestApp, http, type World } from './helpers.js';

describe('Business modules (e2e)', () => {
  let app: INestApplication;
  let w: World;
  const admin = () => bearer(w.tokens.admin);
  const devops = () => bearer(w.tokens.devopsA);

  beforeAll(async () => {
    app = await createTestApp();
    w = await buildWorld(app);
  });
  afterAll(() => app.close());

  describe('projects: CRUD, search, filters, pagination', () => {
    it('creates, reads, updates and deletes a project', async () => {
      const created = await http(app).post('/api/projects').set(admin()).send({ name: 'Billing', description: 'Invoices', teamId: w.teamA }).expect(201);
      expect(created.body).toMatchObject({ name: 'Billing', status: 'ACTIVE', team: { id: w.teamA } });
      await http(app).post('/api/projects').set(admin()).send({ name: 'Billing' }).expect(409);
      const id = created.body.id;
      await http(app).patch(`/api/projects/${id}`).set(admin()).send({ status: 'ARCHIVED' }).expect(200);
      const read = await http(app).get(`/api/projects/${id}`).set(admin()).expect(200);
      expect(read.body.status).toBe('ARCHIVED');
      await http(app).delete(`/api/projects/${id}`).set(admin()).expect(204);
      await http(app).get(`/api/projects/${id}`).set(admin()).expect(404);
    });

    it('validates input: bad enum, unknown field, bad uuid', async () => {
      await http(app).post('/api/projects').set(admin()).send({ name: 'X' }).expect(422);
      await http(app).post('/api/projects').set(admin()).send({ name: 'Valid name', status: 'NOPE' }).expect(422);
      await http(app).post('/api/projects').set(admin()).send({ name: 'Valid name', evil: true }).expect(422);
      await http(app).post('/api/projects').set(admin()).send({ name: 'Valid name', teamId: 'abc' }).expect(422);
      await http(app).post('/api/projects').set(admin()).send({ name: 'Valid name', teamId: '00000000-0000-4000-8000-000000000000' }).expect(404);
    });

    it('paginates, searches, filters and sorts', async () => {
      for (const name of ['Alpha', 'Beta', 'Gamma', 'Delta']) {
        await http(app).post('/api/projects').set(admin()).send({ name, status: name === 'Delta' ? 'PAUSED' : 'ACTIVE' }).expect(201);
      }
      const page1 = await http(app).get('/api/projects?limit=2&page=1&sortBy=name&order=asc').set(admin()).expect(200);
      expect(page1.body.items.map((p: { name: string }) => p.name)).toEqual(['Alpha', 'Beta']);
      expect(page1.body.meta).toMatchObject({ page: 1, limit: 2, total: 6, totalPages: 3 });
      const page3 = await http(app).get('/api/projects?limit=2&page=3&sortBy=name&order=asc').set(admin()).expect(200);
      expect(page3.body.items.map((p: { name: string }) => p.name)).toEqual(['Project A', 'Project B']);
      const search = await http(app).get('/api/projects?search=gam').set(admin()).expect(200);
      expect(search.body.items.map((p: { name: string }) => p.name)).toEqual(['Gamma']);
      const paused = await http(app).get('/api/projects?status=PAUSED').set(admin()).expect(200);
      expect(paused.body.items.map((p: { name: string }) => p.name)).toEqual(['Delta']);
      await http(app).get('/api/projects?limit=1000').set(admin()).expect(422);
      await http(app).get('/api/projects?page=0').set(admin()).expect(422);
    });
  });

  describe('teams & memberships', () => {
    it('manages members and refuses duplicates', async () => {
      const team = await http(app).post('/api/teams').set(admin()).send({ name: 'Security' }).expect(201);
      const add = await http(app).post(`/api/teams/${team.body.id}/members`).set(admin()).send({ userId: w.users.devopsB, role: 'LEAD' }).expect(201);
      expect(add.body).toMatchObject({ role: 'LEAD', user: { id: w.users.devopsB } });
      await http(app).post(`/api/teams/${team.body.id}/members`).set(admin()).send({ userId: w.users.devopsB }).expect(409);
      await http(app).patch(`/api/teams/${team.body.id}/members/${w.users.devopsB}`).set(admin()).send({ role: 'MEMBER' }).expect(200);
      const detail = await http(app).get(`/api/teams/${team.body.id}`).set(admin()).expect(200);
      expect(detail.body.memberships).toHaveLength(1);
      await http(app).delete(`/api/teams/${team.body.id}/members/${w.users.devopsB}`).set(admin()).expect(204);
      await http(app).delete(`/api/teams/${team.body.id}/members/${w.users.devopsB}`).set(admin()).expect(404);
    });

    it('non-admins only see their own teams', async () => {
      const mine = await http(app).get('/api/teams').set(devops()).expect(200);
      expect(mine.body.items.map((t: { id: string }) => t.id)).toEqual([w.teamA]);
    });
  });

  describe('environments, servers, applications', () => {
    it('server CRUD with validation and filters', async () => {
      const body = { environmentId: w.envA, name: 'web-02', provider: 'HETZNER', region: 'fsn1', cpuCores: 4, ramMb: 8192, storageGb: 160, ipAddress: '10.0.0.20' };
      await http(app).post('/api/servers').set(devops()).send({ ...body, ipAddress: 'not-an-ip' }).expect(422);
      await http(app).post('/api/servers').set(devops()).send({ ...body, cpuCores: 0 }).expect(422);
      await http(app).post('/api/servers').set(devops()).send({ ...body, provider: 'MYCLOUD' }).expect(422);
      const created = await http(app).post('/api/servers').set(devops()).send(body).expect(201);
      expect(created.body).toMatchObject({ name: 'web-02', status: 'HEALTHY', latestMetric: null });
      await http(app).post('/api/servers').set(devops()).send(body).expect(409);

      const filtered = await http(app).get('/api/servers?provider=HETZNER').set(devops()).expect(200);
      expect(filtered.body.items.map((s: { name: string }) => s.name)).toEqual(['web-02']);
      const searched = await http(app).get('/api/servers?search=10.0.0.20').set(devops()).expect(200);
      expect(searched.body.meta.total).toBe(1);
      const byProject = await http(app).get(`/api/servers?projectId=${w.projectA}&status=HEALTHY`).set(admin()).expect(200);
      expect(byProject.body.meta.total).toBe(2);

      const updated = await http(app).patch(`/api/servers/${created.body.id}`).set(devops()).send({ status: 'MAINTENANCE' }).expect(200);
      expect(updated.body.status).toBe('MAINTENANCE');
      await http(app).patch(`/api/servers/${created.body.id}`).set(devops()).send({ environmentId: w.envB }).expect(422);
      await http(app).delete(`/api/servers/${created.body.id}`).set(devops()).expect(204);
    });

    it('application operations and filters', async () => {
      const created = await http(app).post('/api/applications').set(devops()).send({ serverId: w.serverA, name: 'api-gateway', version: '2.1.0', status: 'DEPLOYING', port: 8080 }).expect(201);
      expect(created.body.server.environment.project.id).toBe(w.projectA);
      await http(app).post('/api/applications').set(devops()).send({ serverId: w.serverA, name: 'api-gateway', version: '2.1.0' }).expect(409);
      await http(app).post('/api/applications').set(devops()).send({ serverId: w.serverA, name: 'bad-version', version: 'v 1 !' }).expect(422);
      await http(app).patch(`/api/applications/${created.body.id}`).set(devops()).send({ status: 'RUNNING', version: '2.1.1' }).expect(200);
      const running = await http(app).get(`/api/applications?serverId=${w.serverA}&status=RUNNING&search=gateway`).set(devops()).expect(200);
      expect(running.body.items).toHaveLength(1);
      expect(running.body.items[0].version).toBe('2.1.1');
      await http(app).delete(`/api/applications/${created.body.id}`).set(devops()).expect(204);
    });

    it('environments: unique per project, scoped creation', async () => {
      await http(app).post('/api/environments').set(devops()).send({ projectId: w.projectA, name: 'Production', type: 'PRODUCTION' }).expect(409);
      const env = await http(app).post('/api/environments').set(devops()).send({ projectId: w.projectA, name: 'QA', type: 'STAGING' }).expect(201);
      const list = await http(app).get(`/api/environments?projectId=${w.projectA}&type=STAGING`).set(devops()).expect(200);
      expect(list.body.items.map((e: { name: string }) => e.name)).toEqual(['QA']);
      await http(app).delete(`/api/environments/${env.body.id}`).set(devops()).expect(204);
    });
  });

  describe('incident lifecycle', () => {
    it('walks OPEN > INVESTIGATING > RESOLVED > CLOSED and records a timeline', async () => {
      const created = await http(app).post('/api/incidents').set(devops()).send({ title: 'Latency spike', severity: 'WARNING', projectId: w.projectA, serverId: w.serverA, assigneeId: w.users.devopsA }).expect(201);
      const id = created.body.id;
      expect(created.body).toMatchObject({ status: 'OPEN', assignee: { id: w.users.devopsA } });
      await http(app).post(`/api/incidents/${id}/status`).set(devops()).send({ status: 'CLOSED' }).expect(409);
      await http(app).post(`/api/incidents/${id}/status`).set(devops()).send({ status: 'OPEN' }).expect(409);
      await http(app).post(`/api/incidents/${id}/status`).set(devops()).send({ status: 'INVESTIGATING', comment: 'looking at it' }).expect(200);
      await http(app).post(`/api/incidents/${id}/comments`).set(devops()).send({ message: 'Cache is saturated' }).expect(201);
      const resolved = await http(app).post(`/api/incidents/${id}/status`).set(devops()).send({ status: 'RESOLVED' }).expect(200);
      expect(resolved.body.resolvedAt).not.toBeNull();
      await http(app).post(`/api/incidents/${id}/status`).set(devops()).send({ status: 'CLOSED' }).expect(200);
      await http(app).post(`/api/incidents/${id}/status`).set(devops()).send({ status: 'INVESTIGATING' }).expect(409);
      const detail = await http(app).get(`/api/incidents/${id}`).set(devops()).expect(200);
      expect(detail.body.events.map((e: { type: string }) => e.type)).toEqual(['CREATED', 'STATUS_CHANGED', 'COMMENT', 'STATUS_CHANGED', 'STATUS_CHANGED']);
    });

    it('viewers can read incidents of their project but not act on them', async () => {
      const list = await http(app).get('/api/incidents').set(bearer(w.tokens.viewerA)).expect(200);
      expect(list.body.items.length).toBeGreaterThan(0);
      const id = list.body.items[0].id;
      await http(app).get(`/api/incidents/${id}`).set(bearer(w.tokens.viewerA)).expect(200);
      await http(app).get(`/api/incidents/${id}`).set(bearer(w.tokens.viewerB)).expect(404);
      await http(app).post(`/api/incidents/${id}/comments`).set(bearer(w.tokens.viewerA)).send({ message: 'hi' }).expect(403);
      await http(app).post(`/api/incidents/${id}/status`).set(bearer(w.tokens.viewerA)).send({ status: 'INVESTIGATING' }).expect(403);
    });
  });

  it('exposes Swagger UI and an OpenAPI spec documenting at least 20 endpoints with bearer auth', async () => {
    await http(app).get('/api/docs').expect(200);
    const doc = await http(app).get('/api/docs-json').expect(200);
    const operations = Object.values(doc.body.paths as Record<string, object>).flatMap((p) => Object.keys(p));
    expect(operations.length).toBeGreaterThanOrEqual(20);
    expect(doc.body.components.securitySchemes.bearer).toBeDefined();
  });
});
