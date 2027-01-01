import { canTransition, TRANSITIONS } from './incident-lifecycle.js';

describe('incident lifecycle', () => {
  it('allows the nominal path OPEN > INVESTIGATING > RESOLVED > CLOSED', () => {
    expect(canTransition('OPEN', 'INVESTIGATING')).toBe(true);
    expect(canTransition('INVESTIGATING', 'RESOLVED')).toBe(true);
    expect(canTransition('RESOLVED', 'CLOSED')).toBe(true);
  });

  it('allows shortcuts and reopening', () => {
    expect(canTransition('OPEN', 'RESOLVED')).toBe(true);
    expect(canTransition('RESOLVED', 'INVESTIGATING')).toBe(true);
  });

  it('rejects skipping the resolution and leaving CLOSED', () => {
    expect(canTransition('OPEN', 'CLOSED')).toBe(false);
    expect(canTransition('INVESTIGATING', 'CLOSED')).toBe(false);
    expect(TRANSITIONS.CLOSED).toHaveLength(0);
    expect(canTransition('CLOSED', 'OPEN')).toBe(false);
  });

  it('never allows a no-op transition', () => {
    for (const status of Object.keys(TRANSITIONS) as (keyof typeof TRANSITIONS)[]) {
      expect(canTransition(status, status)).toBe(false);
    }
  });
});
