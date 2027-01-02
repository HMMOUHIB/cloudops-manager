import { ServerStatus } from '../servers/entities/server.entity';
import { alertMessage, isTriggered, serverStatus } from './alert-logic';
import { AlertMetric, AlertSeverity } from './entities/alert-rule.entity';

const sample = { cpu: 90, memory: 40, available: true };

describe('isTriggered', () => {
  it('fires only above the threshold', () => {
    expect(isTriggered({ metric: AlertMetric.CPU, threshold: 89 }, sample)).toBe(true);
    expect(isTriggered({ metric: AlertMetric.CPU, threshold: 90 }, sample)).toBe(false);
  });

  it('reads the metric named by the rule', () => {
    expect(isTriggered({ metric: AlertMetric.MEMORY, threshold: 80 }, sample)).toBe(false);
  });

  it('fires an availability rule when the server is down', () => {
    const rule = { metric: AlertMetric.AVAILABILITY, threshold: 0 };
    expect(isTriggered(rule, sample)).toBe(false);
    expect(isTriggered(rule, { ...sample, available: false })).toBe(true);
  });
});

describe('alertMessage', () => {
  it('shows the value and the limit', () => {
    expect(alertMessage({ metric: AlertMetric.CPU, threshold: 75 }, sample)).toBe(
      'CPU at 90% (limit 75%)',
    );
  });
});

describe('serverStatus', () => {
  it('keeps the most serious state', () => {
    const both = [AlertSeverity.WARNING, AlertSeverity.CRITICAL];
    expect(serverStatus(false, both)).toBe(ServerStatus.OFFLINE);
    expect(serverStatus(true, both)).toBe(ServerStatus.CRITICAL);
    expect(serverStatus(true, [AlertSeverity.WARNING])).toBe(ServerStatus.WARNING);
    expect(serverStatus(true, [])).toBe(ServerStatus.HEALTHY);
  });
});
