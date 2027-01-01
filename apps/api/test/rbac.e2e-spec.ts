import type { INestApplication } from '@nestjs/common';
import { bearer, buildWorld, createTestApp, http, type World } from './helpers.js';

type Who = 'admin' | 'devopsA' | 'viewerA';

describe('Role-based access control & ownership (e2e)', () => {
  let app: INestApplication;
  let w: World;

  beforeAll(async () => {
    app = await createTestApp();
    w = await buildWorld(app);
  });
  afterAll(() => app.close());

  const call = (who: Who, method: 'get' | 'post' | 'patch' | 'delete', path: string, body?: object) => {
    const req = http(app)[method](path).set(bearer(w.tokens[who]));
    return body ? req.send(body) : req;
  };

  describe('permission matrix (same-tenant resources)', () => {
    // [description, method, path, body, expected status for admin, devopsA, viewerA]
    const rows: [string, 'get' | 'post' | 'patch' | 'delete', () => string, (() => object) | undefined, number, number, number][] = [
      ['list projects', 'get', () => '/api/projects', undefined, 200, 200, 200],
      ['read dashboard', 'get', () => '/api/dashboard/summary', undefined, 200, 200, 200],
      ['read metrics overview', 'get', () => '/api/monitoring/overview', undefined, 200, 200, 200],
      ['list users', 'get', () => '/api/users', undefined, 200, 403, 403],
      ['user directory', 'get', () => '/api/users/directory', undefined, 200, 200, 403],
      ['create user', 'post', () => '/api/users', () => ({ name: 'Zed Zed', email: `z${Date.now()}@t.io`, password: 'Passw0rdTest', role: 'VIEWER' }), 201, 403, 403],
      ['create team', 'post', () => '/api/teams', () => ({ name: `Team ${Math.random()}` }), 201, 403, 403],
      ['create project', 'post', () => '/api/projects', () => ({ name: `Proj ${Math.random()}` }), 201, 403, 403],
      ['assign user to project', 'post', () => `/api/projects/${w.projectA}/assignments`, () => ({ userId: w.users.devopsB }), 201, 403, 403],
      ['create environment', 'post', () => '/api/environments', () => ({ projectId: w.projectA, name: `Env ${Math.random()}`, type: 'STAGING' }), 201, 201, 403],
      ['create server', 'post', () => '/api/servers', () => ({ environmentId: w.envA, name: `srv-${Math.random()}`.slice(0, 20), provider: 'AWS', region: 'eu-west-3', cpuCores: 2, ramMb: 2048, storageGb: 50, ipAddress: '10.0.0.9' }), 201, 201, 403],
      ['update server', 'patch', () => `/api/servers/${w.serverA}`, () => ({ region: 'eu-west-1' }), 200, 200, 403],
      ['create application', 'post', () => '/api/applications', () => ({ serverId: w.serverA, name: `app-${Math.random()}`.slice(0, 20), version: '1.2.3' }), 201, 201, 403],
      ['create alert rule', 'post', () => '/api/alert-rules', () => ({ name: 'Rule', projectId: w.projectA, metric: 'CPU_USAGE', threshold: 90 }), 201, 201, 403],
      ['take a sample', 'post', () => `/api/monitoring/servers/${w.serverA}/sample`, undefined, 200, 200, 403],
      ['open incident', 'post', () => '/api/incidents', () => ({ title: 'Disk issue', severity: 'WARNING', projectId: w.projectA }), 201, 201, 403],
    ];

    it.each(rows)('%s', async (_name, method, path, body, admin, devops, viewer) => {
      const expected: Record<Who, number> = { admin, devopsA: devops, viewerA: viewer };
      for (const who of ['admin', 'devopsA', 'viewerA'] as Who[]) {
        const res = await call(who, method, path(), body?.());
        expect([who, res.status]).toEqual([who, expected[who]]);
      }
    });
  });

  describe('ownership: guessing an identifier never grants access (IDOR)', () => {
    it('VIEWER of tenant A gets 404 on every tenant B resource', async () => {
      for (const path of [
        `/api/projects/${w.projectB}`,
        `/api/environments/${w.envB}`,
        `/api/servers/${w.serverB}`,
        `/api/applications/${w.appB}`,
        `/api/teams/${w.teamB}`,
        `/api/monitoring/servers/${w.serverB}/latest`,
        `/api/monitoring/servers/${w.serverB}/metrics`,
      ]) {
        const res = await call('viewerA', 'get', path);
        expect([path, res.status]).toEqual([path, 404]);
      }
    });

    it('list endpoints only return the caller tenant', async () => {
      const servers = await call('devopsA', 'get', '/api/servers');
      expect(servers.body.items.length).toBeGreaterThan(0);
      expect(servers.body.items.every((s: { environment: { project: { id: string } } }) => s.environment.project.id === w.projectA)).toBe(true);
      const projects = await call('viewerA', 'get', '/api/projects');
      expect(projects.body.items.map((p: { id: string }) => p.id)).toEqual([w.projectA]);
      const adminProjects = await call('admin', 'get', '/api/projects');
      const ids = adminProjects.body.items.map((p: { id: string }) => p.id);
      expect(ids).toEqual(expect.arrayContaining([w.projectA, w.projectB]));
    });

    it('DEVOPS of tenant A cannot modify or create anything in tenant B', async () => {
      expect((await call('devopsA', 'patch', `/api/servers/${w.serverB}`, { region: 'x-hacked' })).status).toBe(404);
      expect((await call('devopsA', 'delete', `/api/servers/${w.serverB}`)).status).toBe(404);
      expect((await call('devopsA', 'patch', `/api/applications/${w.appB}`, { version: '9.9.9' })).status).toBe(404);
      expect((await call('devopsA', 'post', '/api/servers', { environmentId: w.envB, name: 'rogue-01', provider: 'AWS', region: 'eu', cpuCores: 1, ramMb: 512, storageGb: 10, ipAddress: '10.9.9.9' })).status).toBe(404);
      expect((await call('devopsA', 'post', '/api/applications', { serverId: w.serverB, name: 'rogue', version: '1.0.0' })).status).toBe(404);
      expect((await call('devopsA', 'post', '/api/alert-rules', { name: 'Rogue rule', projectId: w.projectB, metric: 'CPU_USAGE', threshold: 50 })).status).toBe(404);
      expect((await call('devopsA', 'post', '/api/incidents', { title: 'Rogue', severity: 'INFO', projectId: w.projectB })).status).toBe(404);
      expect((await call('devopsA', 'post', `/api/monitoring/servers/${w.serverB}/sample`)).status).toBe(404);
      const untouched = await call('admin', 'get', `/api/servers/${w.serverB}`);
      expect(untouched.body.region).toBe('eu-west-3');
    });

    it('a direct project assignment grants access, removing it revokes it', async () => {
      await call('admin', 'post', `/api/projects/${w.projectB}/assignments`, { userId: w.users.viewerA }).then((r) => expect(r.status).toBe(201));
      expect((await call('viewerA', 'get', `/api/projects/${w.projectB}`)).status).toBe(200);
      expect((await call('viewerA', 'get', `/api/servers/${w.serverB}`)).status).toBe(200);
      await call('admin', 'delete', `/api/projects/${w.projectB}/assignments/${w.users.viewerA}`).then((r) => expect(r.status).toBe(204));
      expect((await call('viewerA', 'get', `/api/servers/${w.serverB}`)).status).toBe(404);
    });

    it('a malformed identifier is rejected before reaching the database', async () => {
      expect((await call('admin', 'get', '/api/servers/1%27%20OR%201=1')).status).toBe(400);
    });
  });
});
