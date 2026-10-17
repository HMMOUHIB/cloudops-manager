import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { AccessService } from '../common/access.service.js';
import type { AuthUser } from '../common/types.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AlertEvaluator } from './alert-evaluator.service.js';
import { RANGE_SECONDS, type RangeKey } from './dto/monitoring.dto.js';
import { MetricsProvider } from './metrics.provider.js';

export interface BucketRow {
  time: string;
  cpu: number | null;
  memory: number | null;
  storage: number | null;
  availability: number | null;
  responseTimeMs: number | null;
}

const round1 = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10);

@Injectable()
export class MonitoringService {
  private readonly logger = new Logger(MonitoringService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly provider: MetricsProvider,
    private readonly evaluator: AlertEvaluator,
  ) {}

  // ───────────── collection (simulated) ─────────────

  /** Takes one sample of a server, stores it, evaluates alert rules and refreshes the server status. */
  async collect(serverId: string, at = new Date()) {
    const server = await this.prisma.server.findUnique({
      where: { id: serverId },
      include: { environment: { select: { projectId: true } } },
    });
    if (!server) throw new NotFoundException('Server not found');
    if (server.status === 'MAINTENANCE') return { server, metric: null };

    const sample = await this.provider.sample(server, at);
    const metric = await this.prisma.metric.create({
      data: { serverId, ...sample, source: this.provider.source, recordedAt: at },
    });
    const status = await this.evaluator.evaluate(server, metric);
    const updated =
      status === server.status
        ? server
        : await this.prisma.server.update({
            where: { id: serverId },
            data: { status },
            include: { environment: { select: { projectId: true } } },
          });
    return { server: updated, metric };
  }

  /** One engine cycle: samples every server that is not under maintenance. */
  async collectAll(at = new Date()): Promise<number> {
    const servers = await this.prisma.server.findMany({
      where: { status: { not: 'MAINTENANCE' } },
      select: { id: true },
    });
    let done = 0;
    for (const { id } of servers) {
      try {
        await this.collect(id, at);
        done++;
      } catch (error) {
        this.logger.error(`Sampling failed for server ${id}: ${error instanceof Error ? error.message : error}`);
      }
    }
    return done;
  }

  async purgeOlderThan(days: number): Promise<number> {
    const cutoff = new Date(Date.now() - days * 86_400_000);
    const { count } = await this.prisma.metric.deleteMany({ where: { recordedAt: { lt: cutoff } } });
    return count;
  }

  // ───────────── queries ─────────────

  /** Aggregated history: the window is split into time buckets averaged in SQL (parameterized query). */
  async bucketed(serverIds: string[], range: RangeKey, points: number): Promise<{ bucketSeconds: number; rows: BucketRow[] }> {
    if (serverIds.length === 0) return { bucketSeconds: 0, rows: [] };
    const windowSeconds = RANGE_SECONDS[range];
    const bucketSeconds = Math.max(30, Math.ceil(windowSeconds / points / 30) * 30);
    const since = new Date(Date.now() - windowSeconds * 1000).toISOString();
    const raw = await this.prisma.$queryRaw<
      { bucket: Date; cpu: number | null; memory: number | null; storage: number | null; availability: number | null; rt: number | null }[]
    >(Prisma.sql`
      SELECT date_bin(make_interval(secs => ${bucketSeconds}::double precision), "recordedAt", TIMESTAMP '2000-01-01') AS bucket,
             AVG("cpuUsage")::float8 AS cpu,
             AVG("memoryUsage")::float8 AS memory,
             AVG("storageUsage")::float8 AS storage,
             (AVG(CASE WHEN "isAvailable" THEN 100 ELSE 0 END))::float8 AS availability,
             AVG("responseTimeMs")::float8 AS rt
      FROM "Metric"
      WHERE "serverId" = ANY(${serverIds}::uuid[]) AND "recordedAt" >= ${since}::timestamp
      GROUP BY bucket
      ORDER BY bucket`);
    return {
      bucketSeconds,
      rows: raw.map((r) => ({
        time: new Date(r.bucket).toISOString(),
        cpu: round1(r.cpu),
        memory: round1(r.memory),
        storage: round1(r.storage),
        availability: round1(r.availability),
        responseTimeMs: r.rt === null ? null : Math.round(r.rt),
      })),
    };
  }

  /** Same aggregation as bucketed(), but kept per server (used by the fleet availability strips). */
  async bucketedPerServer(serverIds: string[], range: RangeKey, points: number) {
    const result = new Map<string, { time: string; availability: number | null; cpu: number | null }[]>();
    if (serverIds.length === 0) return { bucketSeconds: 0, byServer: result };
    const windowSeconds = RANGE_SECONDS[range];
    const bucketSeconds = Math.max(30, Math.ceil(windowSeconds / points / 30) * 30);
    const since = new Date(Date.now() - windowSeconds * 1000).toISOString();
    const raw = await this.prisma.$queryRaw<{ serverId: string; bucket: Date; cpu: number | null; availability: number | null }[]>(Prisma.sql`
      SELECT "serverId",
             date_bin(make_interval(secs => ${bucketSeconds}::double precision), "recordedAt", TIMESTAMP '2000-01-01') AS bucket,
             AVG("cpuUsage")::float8 AS cpu,
             (AVG(CASE WHEN "isAvailable" THEN 100 ELSE 0 END))::float8 AS availability
      FROM "Metric"
      WHERE "serverId" = ANY(${serverIds}::uuid[]) AND "recordedAt" >= ${since}::timestamp
      GROUP BY "serverId", bucket
      ORDER BY bucket`);
    for (const r of raw) {
      const list = result.get(r.serverId) ?? [];
      list.push({ time: new Date(r.bucket).toISOString(), availability: round1(r.availability), cpu: round1(r.cpu) });
      result.set(r.serverId, list);
    }
    return { bucketSeconds, byServer: result };
  }

  async history(user: AuthUser, serverId: string, range: RangeKey, points: number) {
    await this.assertServer(user, serverId);
    const { bucketSeconds, rows } = await this.bucketed([serverId], range, points);
    return { serverId, range, bucketSeconds, source: this.provider.source, points: rows };
  }

  async latest(user: AuthUser, serverId: string) {
    const server = await this.assertServer(user, serverId);
    const [latest, availability] = await Promise.all([
      this.prisma.metric.findFirst({ where: { serverId }, orderBy: { recordedAt: 'desc' } }),
      this.availability([serverId], 86_400_000),
    ]);
    return {
      server: { id: server.id, name: server.name, status: server.status },
      latest: latest && {
        cpuUsage: latest.cpuUsage,
        memoryUsage: latest.memoryUsage,
        storageUsage: latest.storageUsage,
        isAvailable: latest.isAvailable,
        responseTimeMs: latest.responseTimeMs,
        recordedAt: latest.recordedAt,
        source: latest.source,
      },
      availability24h: availability.get(serverId) ?? null,
    };
  }

  async overview(user: AuthUser, projectId?: string) {
    const servers = await this.prisma.server.findMany({
      where: {
        AND: [this.access.serverWhere(user), projectId ? { environment: { projectId } } : {}],
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        status: true,
        environment: { select: { name: true, project: { select: { name: true } } } },
        metrics: { take: 1, orderBy: { recordedAt: 'desc' } },
      },
    });
    const availability = await this.availability(
      servers.map((s) => s.id),
      86_400_000,
    );
    return servers.map((s) => ({
      serverId: s.id,
      name: s.name,
      status: s.status,
      environment: s.environment.name,
      project: s.environment.project.name,
      latest: s.metrics[0]
        ? {
            cpuUsage: s.metrics[0].cpuUsage,
            memoryUsage: s.metrics[0].memoryUsage,
            storageUsage: s.metrics[0].storageUsage,
            isAvailable: s.metrics[0].isAvailable,
            responseTimeMs: s.metrics[0].responseTimeMs,
            recordedAt: s.metrics[0].recordedAt,
            source: s.metrics[0].source,
          }
        : null,
      availability24h: availability.get(s.id) ?? null,
    }));
  }

  /** Reachability percentage per server over a window ending now. */
  async availability(serverIds: string[], windowMs: number): Promise<Map<string, number>> {
    const since = new Date(Date.now() - windowMs);
    const where = { serverId: { in: serverIds }, recordedAt: { gte: since } };
    const [total, up] = await Promise.all([
      this.prisma.metric.groupBy({ by: ['serverId'], where, _count: { _all: true } }),
      this.prisma.metric.groupBy({ by: ['serverId'], where: { ...where, isAvailable: true }, _count: { _all: true } }),
    ]);
    const upBy = new Map(up.map((r) => [r.serverId, r._count._all]));
    return new Map(total.map((r) => [r.serverId, Math.round(((upBy.get(r.serverId) ?? 0) / r._count._all) * 1000) / 10]));
  }

  private async assertServer(user: AuthUser, serverId: string) {
    const server = await this.prisma.server.findFirst({
      where: { id: serverId, ...this.access.serverWhere(user) },
      select: { id: true, name: true, status: true },
    });
    if (!server) throw new NotFoundException('Server not found');
    return server;
  }
}
