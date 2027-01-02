import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThanOrEqual, Not, Repository } from 'typeorm';
import { Alert } from '../alerts/entities/alert.entity';
import { Application } from '../applications/entities/application.entity';
import { Incident, IncidentStatus } from '../incidents/entities/incident.entity';
import { Metric } from '../monitoring/entities/metric.entity';
import { Project } from '../projects/entities/project.entity';
import { Server, ServerStatus } from '../servers/entities/server.entity';

const round = (value: number | null) => (value === null ? null : Math.round(value * 10) / 10);

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Project) private readonly projects: Repository<Project>,
    @InjectRepository(Server) private readonly servers: Repository<Server>,
    @InjectRepository(Application) private readonly applications: Repository<Application>,
    @InjectRepository(Alert) private readonly alerts: Repository<Alert>,
    @InjectRepository(Incident) private readonly incidents: Repository<Incident>,
    @InjectRepository(Metric) private readonly metrics: Repository<Metric>,
  ) {}

  async summary() {
    const lastHour = { createdAt: MoreThanOrEqual(new Date(Date.now() - 3_600_000)) };
    const statuses = Object.values(ServerStatus);

    const counts = await Promise.all(statuses.map((status) => this.servers.countBy({ status })));

    return {
      projects: await this.projects.count(),
      servers: await this.servers.count(),
      applications: await this.applications.count(),
      openAlerts: await this.alerts.countBy({ resolvedAt: IsNull() }),
      activeIncidents: await this.incidents.countBy({ status: Not(IncidentStatus.RESOLVED) }),
      serversByStatus: Object.fromEntries(statuses.map((status, i) => [status, counts[i]])),
      averageCpu: round(await this.metrics.average('cpu', lastHour)),
      averageMemory: round(await this.metrics.average('memory', lastHour)),
      latestAlerts: await this.alerts.find({
        relations: { server: true, rule: true },
        order: { createdAt: 'DESC' },
        take: 5,
      }),
    };
  }
}
