import type { AlertMetric, Comparison, ServerStatus, Severity } from '../generated/prisma/client.js';

export interface MetricValues {
  cpuUsage: number;
  memoryUsage: number;
  storageUsage: number;
  isAvailable: boolean;
}

export interface RuleLike {
  metric: AlertMetric;
  comparison: Comparison;
  threshold: number;
}

/** Reads the value an alert rule watches. AVAILABILITY is 100 when reachable and 0 otherwise. */
export function metricValue(m: MetricValues, metric: AlertMetric): number {
  switch (metric) {
    case 'CPU_USAGE':
      return m.cpuUsage;
    case 'MEMORY_USAGE':
      return m.memoryUsage;
    case 'STORAGE_USAGE':
      return m.storageUsage;
    case 'AVAILABILITY':
      return m.isAvailable ? 100 : 0;
  }
}

/** True when the sample violates the rule. Usage rules are ignored while the server is unreachable (values are 0). */
export function isBreached(rule: RuleLike, m: MetricValues): boolean {
  if (!m.isAvailable && rule.metric !== 'AVAILABILITY') return false;
  const value = metricValue(m, rule.metric);
  return rule.comparison === 'GT' ? value > rule.threshold : value < rule.threshold;
}

/** Percentage points an alerting value must move back past the threshold before the alert closes (avoids flapping). */
export const HYSTERESIS = 1;

/** True when the value is clearly back to normal: strictly past the threshold by HYSTERESIS points. */
export function isCleared(rule: RuleLike, m: MetricValues): boolean {
  const value = metricValue(m, rule.metric);
  return rule.comparison === 'GT' ? value <= rule.threshold - HYSTERESIS : value >= rule.threshold + HYSTERESIS;
}

/** Server status derived from reachability and the severity of its open alerts. */
export function deriveServerStatus(isAvailable: boolean, openSeverities: Severity[]): ServerStatus {
  if (!isAvailable) return 'OFFLINE';
  if (openSeverities.includes('CRITICAL')) return 'CRITICAL';
  if (openSeverities.includes('WARNING')) return 'WARNING';
  return 'HEALTHY';
}

const LABELS: Record<AlertMetric, string> = {
  CPU_USAGE: 'CPU usage',
  MEMORY_USAGE: 'Memory usage',
  STORAGE_USAGE: 'Storage usage',
  AVAILABILITY: 'Availability',
};

export function alertMessage(ruleName: string, rule: RuleLike, value: number): string {
  if (rule.metric === 'AVAILABILITY') return `${ruleName}: server is unreachable`;
  const op = rule.comparison === 'GT' ? 'above' : 'below';
  return `${ruleName}: ${LABELS[rule.metric]} is ${value.toFixed(1)}% (${op} ${rule.threshold}%)`;
}
