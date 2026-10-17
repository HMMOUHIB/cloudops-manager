// Seed script: creates the initial administrator and (optionally) a deterministic demo dataset.
// Safe to re-run: it never overwrites existing users and skips demo data once it was loaded.
// Run with `npm run seed` (dev, builds first) or `node dist/seed/seed.js` (production image).
process.env.MONITORING_INTERVAL_SECONDS = '0'; // no background engine while seeding

import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import type { CloudProvider, SimulationProfile } from '../generated/prisma/client.js';
import { MonitoringService } from '../monitoring/monitoring.service.js';
import { SAMPLE_STEP_MS, simulateSample } from '../monitoring/metric-simulator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { hashPassword } from '../users/users.service.js';

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
const prisma = app.get(PrismaService);
const monitoring = app.get(MonitoringService);

async function ensureUser(email: string, name: string, role: 'ADMIN' | 'DEVOPS' | 'VIEWER', password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;
  return prisma.user.create({ data: { email, name, role, passwordHash: await hashPassword(password) } });
}

try {
  // ───── 1. initial administrator (never overwritten) ─────
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set to seed the administrator');
  const admin = await ensureUser(adminEmail, 'Administrator', 'ADMIN', adminPassword);
  console.log(`Administrator ready: ${admin.email}`);

  if (process.env.SEED_DEMO_DATA !== 'true') {
    console.log('SEED_DEMO_DATA is not "true": demo data skipped.');
  } else if (await prisma.team.findUnique({ where: { name: 'Platform Engineering' } })) {
    console.log('Demo data already present: skipped.');
  } else {
    const demoPassword = process.env.DEMO_PASSWORD;
    if (!demoPassword) throw new Error('DEMO_PASSWORD must be set to seed demo users');

    // ───── 2. demo users, teams, projects ─────
    const devops1 = await ensureUser('devops@cloudops.local', 'Youssef Benali (DevOps)', 'DEVOPS', demoPassword);
    const devops2 = await ensureUser('sara.devops@cloudops.local', 'Sara Alami (DevOps)', 'DEVOPS', demoPassword);
    const viewer1 = await ensureUser('viewer@cloudops.local', 'Imane Idrissi (Viewer)', 'VIEWER', demoPassword);
    const viewer2 = await ensureUser('omar.viewer@cloudops.local', 'Omar Tazi (Viewer)', 'VIEWER', demoPassword);

    const platform = await prisma.team.create({
      data: {
        name: 'Platform Engineering',
        description: 'Runs the e-commerce platform',
        memberships: {
          create: [
            { userId: devops1.id, role: 'LEAD' },
            { userId: devops2.id },
            { userId: viewer1.id },
          ],
        },
      },
    });
    const data = await prisma.team.create({
      data: {
        name: 'Data & Analytics',
        description: 'Owns the internal analytics stack',
        memberships: { create: [{ userId: devops2.id, role: 'LEAD' }, { userId: viewer2.id }] },
      },
    });

    const ecom = await prisma.project.create({
      data: { name: 'E-Commerce Platform', description: 'Public web shop and its database', teamId: platform.id, createdById: admin.id },
    });
    const analytics = await prisma.project.create({
      data: { name: 'Internal Analytics', description: 'ETL jobs and reporting database', teamId: data.id, createdById: admin.id },
    });
    const legacy = await prisma.project.create({
      data: {
        name: 'Legacy Portal',
        description: 'Old intranet portal (maintenance mode)',
        status: 'PAUSED',
        createdById: admin.id,
        // no team: only reachable through a direct assignment
        assignments: { create: [{ userId: viewer2.id }] },
      },
    });

    // ───── 3. environments, servers, applications ─────
    const env = (projectId: string, name: string, type: 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION') =>
      prisma.environment.create({ data: { projectId, name, type } });
    const ecomProd = await env(ecom.id, 'Production', 'PRODUCTION');
    const ecomStg = await env(ecom.id, 'Staging', 'STAGING');
    const ecomDev = await env(ecom.id, 'Development', 'DEVELOPMENT');
    const anaProd = await env(analytics.id, 'Production', 'PRODUCTION');
    const anaStg = await env(analytics.id, 'Staging', 'STAGING');
    const legProd = await env(legacy.id, 'Production', 'PRODUCTION');

    type Spec = [string, string, CloudProvider, string, number, number, number, string, SimulationProfile, [string, string, number?][]];
    const specs: Spec[] = [
      [ecomProd.id, 'ecom-web-01', 'AWS', 'eu-west-3', 4, 8192, 100, '10.10.1.11', 'NORMAL', [['shop-frontend', '2.8.1', 3000], ['nginx', '1.27.2', 80]]],
      [ecomProd.id, 'ecom-web-02', 'AWS', 'eu-west-3', 4, 8192, 100, '10.10.1.12', 'HIGH_CPU', [['shop-frontend', '2.8.1', 3000], ['image-resizer', '0.9.4', 8081]]],
      [ecomProd.id, 'ecom-db-01', 'OVH', 'gra', 8, 32768, 500, '10.10.1.21', 'MEMORY_LEAK', [['postgresql', '16.4', 5432]]],
      [ecomStg.id, 'ecom-stg-01', 'HETZNER', 'fsn1', 2, 4096, 80, '10.10.2.11', 'NORMAL', [['shop-frontend', '2.9.0-rc1', 3000]]],
      [ecomDev.id, 'ecom-dev-01', 'DIGITALOCEAN', 'ams3', 2, 2048, 50, '10.10.3.11', 'FLAKY', [['shop-frontend', '3.0.0-dev', 3000]]],
      [anaProd.id, 'analytics-etl-01', 'AZURE', 'westeurope', 8, 16384, 250, '10.20.1.11', 'NORMAL', [['airflow', '2.10.2', 8080], ['dbt-runner', '1.8.7']]],
      [anaProd.id, 'analytics-db-01', 'GCP', 'europe-west1', 8, 65536, 1000, '10.20.1.21', 'NORMAL', [['clickhouse', '24.8', 8123]]],
      [anaStg.id, 'analytics-stg-01', 'HETZNER', 'nbg1', 2, 4096, 80, '10.20.2.11', 'DOWN', [['airflow', '2.10.2', 8080]]],
      [legProd.id, 'legacy-web-01', 'ON_PREMISE', 'dc-rabat', 2, 4096, 200, '10.30.1.11', 'NORMAL', [['intranet-portal', '1.2.0', 8080]]],
    ];
    const servers = [];
    for (const [environmentId, name, provider, region, cpuCores, ramMb, storageGb, ipAddress, simulationProfile, apps] of specs) {
      servers.push(
        await prisma.server.create({
          data: {
            environmentId,
            name,
            provider,
            region,
            cpuCores,
            ramMb,
            storageGb,
            ipAddress,
            simulationProfile,
            status: name === 'legacy-web-01' ? 'MAINTENANCE' : 'HEALTHY',
            applications: {
              create: apps.map(([appName, version, port]) => ({
                name: appName,
                version,
                port,
                status: name === 'analytics-stg-01' ? 'FAILED' : version.includes('rc') || version.includes('dev') ? 'DEPLOYING' : 'RUNNING',
              })),
            },
          },
        }),
      );
    }

    // ───── 4. alert rules (every server of each project) ─────
    const ruleSet = [
      { name: 'High CPU', metric: 'CPU_USAGE', comparison: 'GT', threshold: 85, severity: 'WARNING' },
      { name: 'CPU saturation', metric: 'CPU_USAGE', comparison: 'GT', threshold: 95, severity: 'CRITICAL' },
      { name: 'High memory', metric: 'MEMORY_USAGE', comparison: 'GT', threshold: 85, severity: 'WARNING' },
      { name: 'Memory exhaustion', metric: 'MEMORY_USAGE', comparison: 'GT', threshold: 95, severity: 'CRITICAL' },
      { name: 'Disk almost full', metric: 'STORAGE_USAGE', comparison: 'GT', threshold: 90, severity: 'WARNING' },
      { name: 'Server unreachable', metric: 'AVAILABILITY', comparison: 'LT', threshold: 50, severity: 'CRITICAL' },
    ] as const;
    for (const project of [ecom, analytics, legacy]) {
      await prisma.alertRule.createMany({ data: ruleSet.map((r) => ({ ...r, projectId: project.id })) });
    }

    // ───── 5. 24h of simulated history (5-minute step), skipped for servers in maintenance ─────
    const now = Date.now();
    const stepMs = SAMPLE_STEP_MS * 10;
    for (const server of servers.filter((s) => s.status !== 'MAINTENANCE')) {
      const rows = [];
      for (let t = now - 24 * 3_600_000; t < now; t += stepMs) {
        const at = new Date(Math.floor(t / SAMPLE_STEP_MS) * SAMPLE_STEP_MS);
        rows.push({ serverId: server.id, ...simulateSample(server, at), source: 'SIMULATED', recordedAt: at });
      }
      await prisma.metric.createMany({ data: rows });
    }

    // ───── 6. one live cycle: evaluates rules, opens alerts / incidents and sets server statuses ─────
    await monitoring.collectAll();

    // ───── 7. historical (already closed) incident with a timeline, for the demo ─────
    const db = servers[2];
    const hoursAgo = (h: number) => new Date(now - h * 3_600_000);
    const closed = await prisma.incident.create({
      data: {
        title: 'Database failover on ecom-db-01',
        description: 'Primary database became unresponsive; traffic was moved to the replica.',
        severity: 'CRITICAL',
        status: 'CLOSED',
        projectId: ecom.id,
        serverId: db.id,
        reporterId: devops1.id,
        assigneeId: devops2.id,
        startedAt: hoursAgo(20),
        resolvedAt: hoursAgo(18),
        events: {
          create: [
            { type: 'CREATED', message: 'Incident opened by Youssef Benali', authorId: devops1.id, createdAt: hoursAgo(20) },
            { type: 'STATUS_CHANGED', message: 'OPEN -> INVESTIGATING: replica promoted', authorId: devops2.id, createdAt: hoursAgo(19.5) },
            { type: 'COMMENT', message: 'Root cause: disk latency spike on the primary node.', authorId: devops2.id, createdAt: hoursAgo(19) },
            { type: 'STATUS_CHANGED', message: 'INVESTIGATING -> RESOLVED', authorId: devops2.id, createdAt: hoursAgo(18) },
            { type: 'STATUS_CHANGED', message: 'RESOLVED -> CLOSED: post-mortem written', authorId: admin.id, createdAt: hoursAgo(17) },
          ],
        },
      },
    });
    const memoryRule = await prisma.alertRule.findFirstOrThrow({ where: { projectId: ecom.id, name: 'Memory exhaustion' } });
    await prisma.alert.create({
      data: {
        ruleId: memoryRule.id,
        serverId: db.id,
        incidentId: closed.id,
        severity: 'CRITICAL',
        status: 'RESOLVED',
        message: 'Memory exhaustion: Memory usage is 96.2% (above 95%)',
        value: 96.2,
        triggeredAt: hoursAgo(20),
        acknowledgedAt: hoursAgo(19.8),
        acknowledgedById: devops1.id,
        resolvedAt: hoursAgo(18),
      },
    });
    await prisma.activityLog.createMany({
      data: [
        { actorId: admin.id, action: 'project.created', entityType: 'Project', entityId: ecom.id, projectId: ecom.id, summary: 'Project "E-Commerce Platform" created', createdAt: hoursAgo(30) },
        { actorId: devops1.id, action: 'incident.created', entityType: 'Incident', entityId: closed.id, projectId: ecom.id, summary: 'CRITICAL incident "Database failover on ecom-db-01" opened', createdAt: hoursAgo(20) },
      ],
    });
    console.log(`Demo data loaded: ${servers.length} servers, 3 projects, 4 demo accounts + admin (password = DEMO_PASSWORD).`);
  }
} finally {
  await app.close();
}
