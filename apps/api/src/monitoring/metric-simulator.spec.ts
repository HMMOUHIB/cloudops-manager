import { simulateSample } from './metric-simulator.js';

const at = new Date('2026-03-10T14:30:00Z');
const server = (simulationProfile: Parameters<typeof simulateSample>[0]['simulationProfile']) => ({
  id: '11111111-1111-4111-8111-111111111111',
  simulationProfile,
});

describe('simulateSample', () => {
  it('is deterministic: same server and instant give the same sample', () => {
    expect(simulateSample(server('NORMAL'), at)).toEqual(simulateSample(server('NORMAL'), at));
  });

  it('differs between servers', () => {
    const other = { ...server('NORMAL'), id: '22222222-2222-4222-8222-222222222222' };
    expect(simulateSample(other, at)).not.toEqual(simulateSample(server('NORMAL'), at));
  });

  it('keeps every percentage within 0-100 over a full day', () => {
    for (const profile of ['NORMAL', 'HIGH_CPU', 'MEMORY_LEAK', 'FLAKY', 'DOWN'] as const) {
      for (let i = 0; i < 2880; i++) {
        const s = simulateSample(server(profile), new Date(at.getTime() + i * 30_000));
        for (const v of [s.cpuUsage, s.memoryUsage, s.storageUsage]) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it('HIGH_CPU stays above 85% (it must trigger the default warning rule)', () => {
    for (let i = 0; i < 200; i++) {
      expect(simulateSample(server('HIGH_CPU'), new Date(at.getTime() + i * 30_000)).cpuUsage).toBeGreaterThan(85);
    }
  });

  it('NORMAL stays below 80% CPU and 80% memory', () => {
    for (let i = 0; i < 2880; i++) {
      const s = simulateSample(server('NORMAL'), new Date(at.getTime() + i * 30_000));
      expect(s.cpuUsage).toBeLessThan(80);
      expect(s.memoryUsage).toBeLessThan(80);
      expect(s.isAvailable).toBe(true);
    }
  });

  it('DOWN is never available and reports zero usage', () => {
    const s = simulateSample(server('DOWN'), at);
    expect(s).toMatchObject({ isAvailable: false, cpuUsage: 0, memoryUsage: 0, responseTimeMs: null });
  });

  it('MEMORY_LEAK grows during its 2-hour cycle', () => {
    const start = new Date('2026-03-10T14:00:00Z'); // cycle boundary (multiple of 2h since epoch)
    const early = simulateSample(server('MEMORY_LEAK'), new Date(start.getTime() + 60_000)).memoryUsage;
    const late = simulateSample(server('MEMORY_LEAK'), new Date(start.getTime() + 100 * 60_000)).memoryUsage;
    expect(late).toBeGreaterThan(early + 20);
  });

  it('FLAKY is down only for the first 4 minutes of each hour', () => {
    const hour = new Date('2026-03-10T15:00:00Z');
    expect(simulateSample(server('FLAKY'), new Date(hour.getTime() + 60_000)).isAvailable).toBe(false);
    expect(simulateSample(server('FLAKY'), new Date(hour.getTime() + 600_000)).isAvailable).toBe(true);
  });
});
