import { FLAME_STAGES, flameLine, flameStage, nextFlame } from '../src/lib/flame';

describe('the streak fire', () => {
  it('burns from day 0 and never shrinks as the streak grows', () => {
    expect(flameStage(0).scale).toBeGreaterThan(0.3);
    for (let d = 1; d <= 400; d++) {
      const [a, b] = [flameStage(d - 1), flameStage(d)];
      for (const k of ['scale', 'sparks', 'sides', 'glow'] as const) expect(b[k]).toBeGreaterThanOrEqual(a[k]);
    }
  });
  it('gets bigger at every stage', () => {
    FLAME_STAGES.slice(1).forEach((s, i) => {
      expect(s.scale).toBeGreaterThan(FLAME_STAGES[i].scale);
      expect(flameStage(s.from)).toBe(s);
      expect(flameStage(s.from - 1)).toBe(FLAME_STAGES[i]);
    });
  });
  it('says what comes next', () => {
    expect(flameLine(0, false)).toMatch(/one question/);
    expect(flameLine(2, true)).toBe('1 more day until it becomes a campfire.');
    expect(flameLine(14, true)).toBe('16 more days until it becomes an inferno.');
    expect(flameLine(5, false)).toMatch(/Study today/);
    expect(nextFlame(100)).toBeNull();
    expect(flameLine(150, true)).toMatch(/as strong/);
  });
});
