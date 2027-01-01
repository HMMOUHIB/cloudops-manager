import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp, setupSwagger } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { hashPassword } from '../src/users/users.service.js';

export const PASSWORD = 'Passw0rdTest';

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  setupSwagger(app);
  await app.init();
  return app;
}

export const http = (app: INestApplication) => request(app.getHttpServer());

/** Empties every table of the (isolated) test database. */
export async function resetDb(prisma: PrismaService) {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "ActivityLog","IncidentEvent","Alert","Incident","AlertRule","Metric","Application","Server",' +
      '"Environment","ProjectAssignment","Project","TeamMembership","Team","User" RESTART IDENTITY CASCADE',
  );
}

export async function login(app: INestApplication, email: string, password = PASSWORD): Promise<string> {
  const res = await http(app).post('/api/auth/login').send({ email, password }).expect(200);
  return res.body.accessToken;
}

export interface World {
  tokens: { admin: string; devopsA: string; viewerA: string; devopsB: string; viewerB: string };
  users: Record<'admin' | 'devopsA' | 'viewerA' | 'devopsB' | 'viewerB', string>;
  teamA: string;
  teamB: string;
  projectA: string;
  projectB: string;
  envA: string;
  envB: string;
  serverA: string;
  serverB: string;
  appA: string;
  appB: string;
}

/**
 * Two isolated tenants:
 *   team A (devopsA, viewerA) -> project A -> env A -> server A -> app A
 *   team B (devopsB, viewerB) -> project B -> env B -> server B -> app B
 * plus one ADMIN who sees everything.
 */
export async function buildWorld(app: INestApplication): Promise<World> {
  const prisma = app.get(PrismaService);
  await resetDb(prisma);
  const passwordHash = await hashPassword(PASSWORD);
  const mk = (email: string, role: 'ADMIN' | 'DEVOPS' | 'VIEWER') =>
    prisma.user.create({ data: { email, name: email.split('@')[0], role, passwordHash } });
  const [admin, devopsA, viewerA, devopsB, viewerB] = await Promise.all([
    mk('admin@t.io', 'ADMIN'),
    mk('devops.a@t.io', 'DEVOPS'),
    mk('viewer.a@t.io', 'VIEWER'),
    mk('devops.b@t.io', 'DEVOPS'),
    mk('viewer.b@t.io', 'VIEWER'),
  ]);
  const tenant = async (label: string, members: string[]) => {
    const team = await prisma.team.create({
      data: { name: `Team ${label}`, memberships: { create: members.map((userId) => ({ userId })) } },
    });
    const project = await prisma.project.create({ data: { name: `Project ${label}`, teamId: team.id } });
    const env = await prisma.environment.create({ data: { projectId: project.id, name: 'Production', type: 'PRODUCTION' } });
    const server = await prisma.server.create({
      data: {
        environmentId: env.id,
        name: `srv-${label}`,
        provider: 'AWS',
        region: 'eu-west-3',
        cpuCores: 2,
        ramMb: 4096,
        storageGb: 80,
        ipAddress: '10.0.0.1',
      },
    });
    const application = await prisma.application.create({ data: { serverId: server.id, name: `app-${label}`, version: '1.0.0' } });
    return { team, project, env, server, application };
  };
  const a = await tenant('A', [devopsA.id, viewerA.id]);
  const b = await tenant('B', [devopsB.id, viewerB.id]);
  return {
    tokens: {
      admin: await login(app, 'admin@t.io'),
      devopsA: await login(app, 'devops.a@t.io'),
      viewerA: await login(app, 'viewer.a@t.io'),
      devopsB: await login(app, 'devops.b@t.io'),
      viewerB: await login(app, 'viewer.b@t.io'),
    },
    users: { admin: admin.id, devopsA: devopsA.id, viewerA: viewerA.id, devopsB: devopsB.id, viewerB: viewerB.id },
    teamA: a.team.id,
    teamB: b.team.id,
    projectA: a.project.id,
    projectB: b.project.id,
    envA: a.env.id,
    envB: b.env.id,
    serverA: a.server.id,
    serverB: b.server.id,
    appA: a.application.id,
    appB: b.application.id,
  };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
