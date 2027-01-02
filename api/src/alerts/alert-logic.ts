import { ServerStatus } from '../servers/entities/server.entity';
import { AlertMetric, AlertSeverity } from './entities/alert-rule.entity';

interface Rule {
  metric: AlertMetric;
  threshold: number;
}

interface Sample {
  cpu: number;
  memory: number;
  available: boolean;
}

export function isTriggered(rule: Rule, sample: Sample): boolean {
  if (rule.metric === AlertMetric.AVAILABILITY) return !sample.available;
  const value = rule.metric === AlertMetric.CPU ? sample.cpu : sample.memory;
  return value > rule.threshold;
}

export function alertMessage(rule: Rule, sample: Sample): string {
  if (rule.metric === AlertMetric.AVAILABILITY) return 'Server unreachable';
  const value = rule.metric === AlertMetric.CPU ? sample.cpu : sample.memory;
  return `${rule.metric} at ${value}% (limit ${rule.threshold}%)`;
}

export function serverStatus(available: boolean, openSeverities: AlertSeverity[]): ServerStatus {
  if (!available) return ServerStatus.OFFLINE;
  if (openSeverities.includes(AlertSeverity.CRITICAL)) return ServerStatus.CRITICAL;
  if (openSeverities.includes(AlertSeverity.WARNING)) return ServerStatus.WARNING;
  return ServerStatus.HEALTHY;
}
