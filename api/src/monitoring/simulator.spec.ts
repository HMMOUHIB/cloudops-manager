import { nextSample } from './simulator';

describe('nextSample', () => {
  const previous = { cpu: 50, memory: 60, available: true };

  it('moves at most 10 points from the previous sample', () => {
    expect(nextSample(previous, () => 1)).toEqual({ cpu: 60, memory: 70, available: true });
    expect(nextSample(previous, () => 0)).toEqual({ cpu: 40, memory: 50, available: false });
  });

  it('stays between 5 and 99', () => {
    expect(nextSample({ cpu: 98, memory: 98, available: true }, () => 1).cpu).toBe(99);
    expect(nextSample({ cpu: 6, memory: 6, available: true }, () => 0).cpu).toBe(5);
  });
});
