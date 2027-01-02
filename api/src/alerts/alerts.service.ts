import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, IsNull, Not, Repository } from 'typeorm';
import { IncidentsService } from '../incidents/incidents.service';
import { Server, ServerStatus } from '../servers/entities/server.entity';
import { alertMessage, isTriggered, serverStatus } from './alert-logic';
import { AlertRulesService } from './alert-rules.service';
import { AlertQueryDto } from './dto/alert-query.dto';
import { AlertSeverity } from './entities/alert-rule.entity';
import { Alert } from './entities/alert.entity';

interface ServerSample {
  serverId: string;
  cpu: number;
  memory: number;
  available: boolean;
}

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Alert)
    private readonly alertsRepository: Repository<Alert>,
    @InjectRepository(Server)
    private readonly serversRepository: Repository<Server>,
    private readonly rulesService: AlertRulesService,
    private readonly incidentsService: IncidentsService,
  ) {}

  async findAll({ page, limit, state, serverId }: AlertQueryDto) {
    const where: FindOptionsWhere<Alert> = {};
    if (serverId) where.serverId = serverId;
    if (state === 'open') where.resolvedAt = IsNull();
    if (state === 'resolved') where.resolvedAt = Not(IsNull());

    const [items, total] = await this.alertsRepository.findAndCount({
      where,
      relations: { server: true, rule: true },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async evaluate(sample: ServerSample): Promise<void> {
    const { serverId } = sample;
    const open = await this.alertsRepository.find({
      where: { serverId, resolvedAt: IsNull() },
      relations: { rule: true },
    });
    const severities: AlertSeverity[] = [];

    for (const rule of await this.rulesService.findAll()) {
      const current = open.find((alert) => alert.ruleId === rule.id);
      const triggered = rule.enabled && isTriggered(rule, sample);

      if (triggered) severities.push(rule.severity);
      if (current && !triggered) {
        await this.alertsRepository.update(current.id, { resolvedAt: new Date() });
      }
      if (triggered && !current) {
        const message = alertMessage(rule, sample);
        const incident =
          rule.severity === AlertSeverity.CRITICAL
            ? await this.incidentsService.openFor(serverId, message)
            : null;
        await this.alertsRepository.save({
          message,
          serverId,
          ruleId: rule.id,
          incidentId: incident?.id ?? null,
        });
      }
    }

    await this.serversRepository.update(
      { id: serverId, status: Not(ServerStatus.MAINTENANCE) },
      { status: serverStatus(sample.available, severities) },
    );
  }
}
