import { Injectable } from '@nestjs/common';
import { ActivityService } from '../activity/activity.service.js';
import type { Alert, AlertRule, ServerStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { alertMessage, deriveServerStatus, isBreached, isCleared, type MetricValues, metricValue } from './alert-logic.js';

export interface EvalServer {
  id: string;
  name: string;
  environment: { projectId: string };
}

/**
 * Turns a metric sample into alerts:
 *  - a breached rule opens ONE alert per (rule, server) and keeps updating its value (no duplicate per polling cycle);
 *  - when the value is back to normal the alert is resolved automatically;
 *  - a CRITICAL alert opens (or joins) an incident for the server.
 * Evaluations of the same server are serialized so a manual sample cannot race with the periodic engine.
 */
@Injectable()
export class AlertEvaluator {
  private readonly queues = new Map<string, Promise<unknown>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  evaluate(server: EvalServer, metric: MetricValues): Promise<ServerStatus> {
    const previous = this.queues.get(server.id) ?? Promise.resolve();
    const run = previous.catch(() => undefined).then(() => this.run(server, metric));
    this.queues.set(server.id, run);
    void run.finally(() => {
      if (this.queues.get(server.id) === run) this.queues.delete(server.id);
    });
    return run;
  }

  private async run(server: EvalServer, metric: MetricValues): Promise<ServerStatus> {
    const projectId = server.environment.projectId;
    const rules = await this.prisma.alertRule.findMany({
      where: { enabled: true, projectId, OR: [{ serverId: null }, { serverId: server.id }] },
    });
    const active = await this.prisma.alert.findMany({
      where: { serverId: server.id, status: { in: ['OPEN', 'ACKNOWLEDGED'] } },
    });
    const stillActive: Alert[] = [];

    for (const rule of rules) {
      const existing = active.find((a) => a.ruleId === rule.id);
      const value = metricValue(metric, rule.metric);
      if (isBreached(rule, metric)) {
        if (existing) {
          if (existing.value !== value) {
            stillActive.push(await this.prisma.alert.update({ where: { id: existing.id }, data: { value } }));
          } else stillActive.push(existing);
        } else {
          stillActive.push(await this.open(server, rule, value));
        }
      } else if (existing) {
        // a usage alert stays as-is while the machine is unreachable (usage values are meaningless then),
        // and while the value is only just under the threshold (hysteresis: no open/close flapping)
        if ((!metric.isAvailable && rule.metric !== 'AVAILABILITY') || !isCleared(rule, metric)) stillActive.push(existing);
        else await this.resolve(server, existing, 'back to normal');
      }
    }
    // alerts whose rule was disabled in the meantime are closed too
    for (const orphan of active.filter((a) => !rules.some((r) => r.id === a.ruleId))) {
      await this.resolve(server, orphan, 'rule disabled');
    }
    return deriveServerStatus(
      metric.isAvailable,
      stillActive.map((a) => a.severity),
    );
  }

  private async open(server: EvalServer, rule: AlertRule, value: number): Promise<Alert> {
    const message = alertMessage(rule.name, rule, value);
    const alert = await this.prisma.alert.create({
      data: { ruleId: rule.id, serverId: server.id, severity: rule.severity, message, value },
    });
    await this.activity.log({
      action: 'alert.triggered',
      entityType: 'Alert',
      entityId: alert.id,
      projectId: server.environment.projectId,
      summary: `${rule.severity} alert on ${server.name}: ${message}`,
    });
    return rule.severity === 'CRITICAL' ? this.attachIncident(server, alert) : alert;
  }

  private async resolve(server: EvalServer, alert: Alert, reason: string) {
    await this.prisma.alert.update({ where: { id: alert.id }, data: { status: 'RESOLVED', resolvedAt: new Date() } });
    await this.activity.log({
      action: 'alert.resolved',
      entityType: 'Alert',
      entityId: alert.id,
      projectId: server.environment.projectId,
      summary: `Alert on ${server.name} resolved automatically (${reason})`,
    });
  }

  private async attachIncident(server: EvalServer, alert: Alert): Promise<Alert> {
    let incident = await this.prisma.incident.findFirst({
      where: { serverId: server.id, status: { in: ['OPEN', 'INVESTIGATING'] } },
      orderBy: { startedAt: 'desc' },
    });
    if (!incident) {
      incident = await this.prisma.incident.create({
        data: {
          title: `Critical alert on ${server.name}`,
          description: alert.message,
          severity: 'CRITICAL',
          projectId: server.environment.projectId,
          serverId: server.id,
          events: { create: { type: 'CREATED', message: 'Incident opened automatically from a critical alert' } },
        },
      });
    } else {
      await this.prisma.incidentEvent.create({
        data: { incidentId: incident.id, type: 'ALERT_LINKED', message: alert.message },
      });
    }
    return this.prisma.alert.update({ where: { id: alert.id }, data: { incidentId: incident.id } });
  }
}
