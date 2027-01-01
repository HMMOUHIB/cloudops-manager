import { alertMessage, deriveServerStatus, HYSTERESIS, isBreached, isCleared, metricValue } from './alert-logic.js';

const ok = { cpuUsage: 90, memoryUsage: 40, storageUsage: 50, isAvailable: true };
const down = { cpuUsage: 0, memoryUsage: 0, storageUsage: 50, isAvailable: false };

describe('alert logic', () => {
  it('reads the watched value, availability being 100 or 0', () => {
    expect(metricValue(ok, 'CPU_USAGE')).toBe(90);
    expect(metricValue(ok, 'MEMORY_USAGE')).toBe(40);
    expect(metricValue(ok, 'AVAILABILITY')).toBe(100);
    expect(metricValue(down, 'AVAILABILITY')).toBe(0);
  });

  it('GT breaches only strictly above the threshold', () => {
    expect(isBreached({ metric: 'CPU_USAGE', comparison: 'GT', threshold: 85 }, ok)).toBe(true);
    expect(isBreached({ metric: 'CPU_USAGE', comparison: 'GT', threshold: 90 }, ok)).toBe(false);
    expect(isBreached({ metric: 'MEMORY_USAGE', comparison: 'GT', threshold: 85 }, ok)).toBe(false);
  });

  it('LT breaches only strictly below the threshold', () => {
    expect(isBreached({ metric: 'AVAILABILITY', comparison: 'LT', threshold: 50 }, down)).toBe(true);
    expect(isBreached({ metric: 'AVAILABILITY', comparison: 'LT', threshold: 50 }, ok)).toBe(false);
  });

  it('ignores usage rules while the server is unreachable', () => {
    expect(isBreached({ metric: 'CPU_USAGE', comparison: 'LT', threshold: 10 }, down)).toBe(false);
  });

  it('keeps an alert open until the value is clearly back to normal (hysteresis)', () => {
    const rule = { metric: 'CPU_USAGE', comparison: 'GT', threshold: 85 } as const;
    const at = (cpuUsage: number) => ({ ...ok, cpuUsage });
    expect(isBreached(rule, at(85.4))).toBe(true);
    expect(isCleared(rule, at(84.5))).toBe(false); // under the threshold, but not by HYSTERESIS yet
    expect(isCleared(rule, at(85 - HYSTERESIS))).toBe(true);
    const low = { metric: 'AVAILABILITY', comparison: 'LT', threshold: 50 } as const;
    expect(isCleared(low, ok)).toBe(true);
    expect(isCleared(low, down)).toBe(false);
  });

  it('derives the server status from reachability and open alert severities', () => {
    expect(deriveServerStatus(false, [])).toBe('OFFLINE');
    expect(deriveServerStatus(true, ['WARNING', 'CRITICAL'])).toBe('CRITICAL');
    expect(deriveServerStatus(true, ['INFO', 'WARNING'])).toBe('WARNING');
    expect(deriveServerStatus(true, ['INFO'])).toBe('HEALTHY');
    expect(deriveServerStatus(true, [])).toBe('HEALTHY');
  });

  it('builds readable alert messages', () => {
    expect(alertMessage('High CPU', { metric: 'CPU_USAGE', comparison: 'GT', threshold: 85 }, 91.234)).toBe(
      'High CPU: CPU usage is 91.2% (above 85%)',
    );
    expect(alertMessage('Down', { metric: 'AVAILABILITY', comparison: 'LT', threshold: 50 }, 0)).toContain('unreachable');
  });
});
