import { Injectable } from '@nestjs/common';
import { AccessService } from '../common/access.service.js';
import type { AuthUser } from '../common/types.js';
import { RANGE_SECONDS, type RangeKey } from '../monitoring/dto/monitoring.dto.js';
import { MonitoringService } from '../monitoring/monitoring.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const pct = (part: number, total: number) => (total === 0 ? null : Math.round((part / total) * 1000) / 10);
const round1 = (v: number | null | undefined) => (v == null ? null : Math.round(v * 10) / 10);

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly monitoring: MonitoringService,
  ) {}

  /** Every figure is computed over the resources visible to the caller, optionally narrowed to one project. */
  async summary(user: AuthUser, range: RangeKey, projectId?: string) {
    const projectWhere = { AND: [this.access.projectWhere(user), projectId ? { id: projectId } : {}] };
    const serverWhere = { AND: [this.access.serverWhere(user), projectId ? { environment: { projectId } } : {}] };
    const since = new Date(Date.now() - RANGE_SECONDS[range] * 1000);

    const servers = await this.prisma.server.findMany({ where: serverWhere, select: { id: true, status: true } });
    const serverIds = servers.map((s) => s.id);
    const inRange = { serverId: { in: serverIds }, recordedAt: { gte: since } };
    const activeAlert = { serverId: { in: serverIds }, status: { in: ['OPEN', 'ACKNOWLEDGED'] as ('OPEN' | 'ACKNOWLEDGED')[] } };

    const [projectsTotal, projectsActive, apps, alertsBySeverity, affected, openIncidents, samples, upSamples, averages] =
      await Promise.all([
        this.prisma.project.count({ where: projectWhere }),
        this.prisma.project.count({ where: { AND: [projectWhere, { status: 'ACTIVE' }] } }),
        this.prisma.application.groupBy({ by: ['status'], where: { serverId: { in: serverIds } }, _count: { _all: true } }),
        this.prisma.alert.groupBy({ by: ['severity'], where: activeAlert, _count: { _all: true } }),
        this.prisma.alert.groupBy({ by: ['serverId'], where: activeAlert }),
        this.prisma.incident.count({
          where: {
            AND: [
              this.access.incidentWhere(user),
              projectId ? { projectId } : {},
              { status: { in: ['OPEN', 'INVESTIGATING'] } },
            ],
          },
        }),
        this.prisma.metric.count({ where: inRange }),
        this.prisma.metric.count({ where: { ...inRange, isAvailable: true } }),
        this.prisma.metric.aggregate({
          where: { ...inRange, isAvailable: true },
          _avg: { cpuUsage: true, memoryUsage: true },
        }),
      ]);

    const serverCount = (status: string) => servers.filter((s) => s.status === status).length;
    const appCount = (status: string) => apps.find((a) => a.status === status)?._count._all ?? 0;
    const sev = (s: string) => alertsBySeverity.find((a) => a.severity === s)?._count._all ?? 0;

    return {
      range,
      projects: { total: projectsTotal, active: projectsActive },
      servers: {
        total: servers.length,
        healthy: serverCount('HEALTHY'),
        warning: serverCount('WARNING'),
        critical: serverCount('CRITICAL'),
        offline: serverCount('OFFLINE'),
        maintenance: serverCount('MAINTENANCE'),
      },
      applications: {
        total: apps.reduce((n, a) => n + a._count._all, 0),
        running: appCount('RUNNING'),
        stopped: appCount('STOPPED'),
        deploying: appCount('DEPLOYING'),
        failed: appCount('FAILED'),
      },
      alerts: {
        active: sev('INFO') + sev('WARNING') + sev('CRITICAL'),
        bySeverity: { INFO: sev('INFO'), WARNING: sev('WARNING'), CRITICAL: sev('CRITICAL') },
        affectedServers: affected.length,
      },
      incidents: { open: openIncidents },
      availability: pct(upSamples, samples),
      avgCpu: round1(averages._avg.cpuUsage),
      avgMemory: round1(averages._avg.memoryUsage),
      metricsSource: 'SIMULATED',
    };
  }

  /** Fleet-wide CPU / memory / availability averaged per time bucket. */
  async trends(user: AuthUser, range: RangeKey, projectId?: string) {
    const servers = await this.prisma.server.findMany({
      where: { AND: [this.access.serverWhere(user), projectId ? { environment: { projectId } } : {}] },
      select: { id: true },
    });
    const { bucketSeconds, rows } = await this.monitoring.bucketed(
      servers.map((s) => s.id),
      range,
      48,
    );
    return { range, bucketSeconds, serverCount: servers.length, source: 'SIMULATED', points: rows };
  }

  /** One row per visible server with its availability strip: the dashboard "fleet heartbeat". */
  async fleet(user: AuthUser, range: RangeKey, projectId?: string) {
    const servers = await this.prisma.server.findMany({
      where: { AND: [this.access.serverWhere(user), projectId ? { environment: { projectId } } : {}] },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        status: true,
        environment: { select: { name: true, project: { select: { id: true, name: true } } } },
      },
    });
    const ids = servers.map((s) => s.id);
    const [{ bucketSeconds, byServer }, availability] = await Promise.all([
      this.monitoring.bucketedPerServer(ids, range, 48),
      this.monitoring.availability(ids, RANGE_SECONDS[range] * 1000),
    ]);
    return {
      range,
      bucketSeconds,
      source: 'SIMULATED',
      servers: servers.map((s) => ({
        serverId: s.id,
        name: s.name,
        status: s.status,
        environment: s.environment.name,
        project: s.environment.project,
        availability: availability.get(s.id) ?? null,
        strip: byServer.get(s.id) ?? [],
      })),
    };
  }

  async activity(user: AuthUser, limit: number) {
    const projects = await this.prisma.project.findMany({ where: this.access.projectWhere(user), select: { id: true } });
    return this.prisma.activityLog.findMany({
      where: user.role === 'ADMIN' ? {} : { projectId: { in: projects.map((p) => p.id) } },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { actor: { select: { id: true, name: true } } },
    });
  }
}
