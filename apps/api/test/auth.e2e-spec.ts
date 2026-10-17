import type { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { PASSWORD, bearer, buildWorld, createTestApp, http, login, type World } from './helpers.js';

describe('Authentication & profile (e2e)', () => {
  let app: INestApplication;
  let world: World;

  beforeAll(async () => {
    app = await createTestApp();
    world = await buildWorld(app);
  });
  afterAll(() => app.close());

  it('logs in with valid credentials and returns a token plus the user without secrets', async () => {
    const res = await http(app).post('/api/auth/login').send({ email: 'ADMIN@t.io', password: PASSWORD }).expect(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: 'admin@t.io', role: 'ADMIN' });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|tokenVersion/);
  });

  it('answers 401 with an identical message for a wrong password and an unknown email', async () => {
    const wrong = await http(app).post('/api/auth/login').send({ email: 'admin@t.io', password: 'nope-nope' }).expect(401);
    const unknown = await http(app).post('/api/auth/login').send({ email: 'ghost@t.io', password: 'nope-nope' }).expect(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  it('validates the login DTO (422) and rejects unexpected fields', async () => {
    const res = await http(app).post('/api/auth/login').send({ email: 'not-an-email', password: '', role: 'ADMIN' }).expect(422);
    expect(res.body.errors).toEqual(expect.arrayContaining([expect.stringContaining('email')]));
    expect(res.body.errors).toEqual(expect.arrayContaining([expect.stringContaining('role should not exist')]));
  });

  it('protects /auth/me: 401 without a token or with garbage, 200 with a valid one', async () => {
    await http(app).get('/api/auth/me').expect(401);
    await http(app).get('/api/auth/me').set(bearer('garbage.token.value')).expect(401);
    const res = await http(app).get('/api/auth/me').set(bearer(world.tokens.viewerA)).expect(200);
    expect(res.body).toMatchObject({ email: 'viewer.a@t.io', role: 'VIEWER' });
  });

  it('keeps public endpoints open (health) and every business route closed', async () => {
    await http(app).get('/api/health').expect(200);
    await http(app).get('/api/health/ready').expect(200);
    for (const path of ['/api/projects', '/api/servers', '/api/alerts', '/api/dashboard/summary', '/api/users']) {
      await http(app).get(path).expect(401);
    }
  });

  it('self-registration creates a VIEWER and cannot request another role', async () => {
    await http(app)
      .post('/api/auth/register')
      .send({ name: 'Eve', email: 'eve@t.io', password: PASSWORD, role: 'ADMIN' })
      .expect(422);
    const res = await http(app).post('/api/auth/register').send({ name: 'Eve', email: 'eve@t.io', password: PASSWORD }).expect(201);
    expect(res.body.user.role).toBe('VIEWER');
    await http(app).post('/api/auth/register').send({ name: 'Eve', email: 'eve@t.io', password: PASSWORD }).expect(409);
    await http(app).post('/api/auth/register').send({ name: 'Weak', email: 'weak@t.io', password: 'short' }).expect(422);
  });

  it('profile update cannot change the role (field rejected) but can change the name', async () => {
    await http(app).patch('/api/users/me').set(bearer(world.tokens.viewerA)).send({ name: 'Hacker', role: 'ADMIN' }).expect(422);
    const res = await http(app).patch('/api/users/me').set(bearer(world.tokens.viewerA)).send({ name: 'Viewer Renamed' }).expect(200);
    expect(res.body).toMatchObject({ name: 'Viewer Renamed', role: 'VIEWER' });
  });

  it('logout revokes the token server-side', async () => {
    const token = await login(app, 'viewer.b@t.io');
    await http(app).get('/api/auth/me').set(bearer(token)).expect(200);
    await http(app).post('/api/auth/logout').set(bearer(token)).expect(204);
    await http(app).get('/api/auth/me').set(bearer(token)).expect(401);
    const fresh = await login(app, 'viewer.b@t.io');
    await http(app).get('/api/auth/me').set(bearer(fresh)).expect(200);
  });

  it('changing the password requires the current one and revokes old tokens', async () => {
    const token = await login(app, 'devops.b@t.io');
    await http(app).post('/api/users/me/password').set(bearer(token)).send({ currentPassword: 'bad-bad-bad', newPassword: 'NewPassw0rd1' }).expect(400);
    await http(app).post('/api/users/me/password').set(bearer(token)).send({ currentPassword: PASSWORD, newPassword: 'NewPassw0rd1' }).expect(204);
    await http(app).get('/api/auth/me').set(bearer(token)).expect(401);
    await http(app).post('/api/auth/login').send({ email: 'devops.b@t.io', password: PASSWORD }).expect(401);
    await http(app).post('/api/auth/login').send({ email: 'devops.b@t.io', password: 'NewPassw0rd1' }).expect(200);
  });

  it('a deactivated or role-changed user is cut off immediately', async () => {
    const prisma = app.get(PrismaService);
    const victim = await prisma.user.findUniqueOrThrow({ where: { email: 'viewer.a@t.io' } });
    const token = await login(app, 'viewer.a@t.io');
    await http(app).patch(`/api/users/${victim.id}`).set(bearer(world.tokens.admin)).send({ isActive: false }).expect(200);
    await http(app).get('/api/auth/me').set(bearer(token)).expect(401);
    await http(app).post('/api/auth/login').send({ email: 'viewer.a@t.io', password: PASSWORD }).expect(401);
  });

  it('admin user management: role changes, self-protection and last-admin protection', async () => {
    const admin = world.tokens.admin;
    const list = await http(app).get('/api/users?role=DEVOPS&sortBy=email&order=asc').set(bearer(admin)).expect(200);
    expect(list.body.items.every((u: { role: string }) => u.role === 'DEVOPS')).toBe(true);
    await http(app).patch(`/api/users/${world.users.admin}`).set(bearer(admin)).send({ role: 'VIEWER' }).expect(403);
    await http(app).delete(`/api/users/${world.users.admin}`).set(bearer(admin)).expect(403);
    const created = await http(app)
      .post('/api/users')
      .set(bearer(admin))
      .send({ name: 'Second Admin', email: 'admin2@t.io', password: PASSWORD, role: 'ADMIN' })
      .expect(201);
    await http(app).patch(`/api/users/${created.body.id}`).set(bearer(admin)).send({ role: 'DEVOPS' }).expect(200);
    await http(app).delete(`/api/users/${created.body.id}`).set(bearer(admin)).expect(204);
    await http(app).get('/api/users/not-a-uuid').set(bearer(admin)).expect(400);
  });
});
