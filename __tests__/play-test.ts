import { TOPICS_MAP } from '../src/data/blueprint';
import { BUNDLED_QUESTIONS } from '../src/data/questions';
import { BARE, GEAR, LockerStats, nextUnlock, outfitFrom, PAINT, SLOTS, surprise, toSaved, unlockedIds } from '../src/lib/locker';
import { hills, pines } from '../src/lib/scenery';
import { seeded } from '../src/lib/random';
import { multiplier, nextRound, RUSH_MAX_XP, RUSH_PORTS, rushPoints, rushXp } from '../src/lib/portRush';
import { buildRide, splitPoint } from '../src/lib/ride';
import { calendarWeeks, xpLevel } from '../src/lib/calendar';
import { daysLeftInWeek, weeklyPunches, weekStart } from '../src/lib/weekly';

describe('ride', () => {
  it('shows every key point in order and ends on a question, for every topic', () => {
    for (const t of TOPICS_MAP) {
      const bank = BUNDLED_QUESTIONS.filter((q) => q.topic === t.section && q.subtopic === t.title);
      const steps = buildRide(t, bank, seeded(3));
      const points = steps.filter((s) => s.kind === 'point');
      expect(points.map((s) => s.index)).toEqual(t.keyPoints.map((_, i) => i));
      const checks = steps.flatMap((s) => (s.kind === 'check' ? [s.question.id] : []));
      expect(checks.length).toBeGreaterThanOrEqual(2);
      expect(new Set(checks).size).toBe(checks.length);
      expect(steps[steps.length - 1].kind).toBe('check');
    }
  });
  it('still works with no questions', () => {
    expect(buildRide(TOPICS_MAP[0], []).every((s) => s.kind === 'point')).toBe(true);
  });
  it('splits a short lead-in but leaves full sentences alone', () => {
    expect(splitPoint('Router ID: manual first')).toEqual({ title: 'Router ID', text: 'Manual first' });
    expect(splitPoint('Routers connect networks.').title).toBeNull();
    expect(splitPoint('A long sentence that goes on for quite a while before: this').title).toBeNull();
  });
});

describe('port rush', () => {
  it('always has four different ports with exactly one right, and never repeats a service', () => {
    const rng = seeded(9);
    let prev: string | null = null;
    for (let i = 0; i < 500; i++) {
      const r = nextRound(prev, ['SSH / SCP / SFTP', 'DNS'], rng);
      expect(new Set(r.options).size).toBe(4);
      expect(r.options.filter((o) => o === r.service.port)).toHaveLength(1);
      expect(r.service.name).not.toBe(prev);
      expect(r.service.transport).not.toBe('IP');
      prev = r.service.name;
    }
  });
  it('has no two services on the same port, so an answer is never ambiguous', () => {
    expect(new Set(RUSH_PORTS.map((p) => p.port)).size).toBe(RUSH_PORTS.length);
  });
  it('raises the multiplier with a combo and caps XP', () => {
    expect([1, 3, 4, 8, 12, 40].map(multiplier)).toEqual([1, 1, 2, 3, 4, 4]);
    expect(rushPoints(4)).toBe(20);
    expect(rushXp(500)).toBe(RUSH_MAX_XP);
  });
});

describe('weekly pass', () => {
  it('starts on Monday, including across a year end', () => {
    expect(weekStart('2026-12-21')).toBe('2026-12-21');
    expect(weekStart('2026-12-27')).toBe('2026-12-21');
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
    expect(daysLeftInWeek('2026-12-21')).toBe(7);
    expect(daysLeftInWeek('2026-12-27')).toBe(1);
  });
  it('caps progress and punches at the target', () => {
    const p = weeklyPunches({ days: 5, questions: 900, cards: 0, subnets: 14, stops: 3, minutes: 0 });
    expect(p.filter((x) => x.done).map((x) => x.id)).toEqual(['days', 'questions', 'stops']);
    expect(p[1].progress).toBe(p[1].target);
  });
});

describe('study calendar', () => {
  it('ends with this week, Monday first, and marks days ahead', () => {
    const weeks = calendarWeeks('2026-12-23', [{ day: '2026-12-22', xp: 130, frozen: 0 }, { day: '2026-12-20', xp: 0, frozen: 1 }], 15);
    expect(weeks).toHaveLength(15);
    expect(weeks[14][0].day).toBe('2026-12-21');
    expect(weeks[14][1].level).toBe(3);
    expect(weeks[13][6]).toMatchObject({ frozen: true, level: 0 });
    expect(weeks[14].map((d) => d.future)).toEqual([false, false, false, true, true, true, true]);
    expect([0, 1, 50, 120, 250].map(xpLevel)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('locker', () => {
  const zero: LockerStats = { level: 1, longestStreak: 0, labs: 0, subnets: 0, cards: 0, stops: 0, passes: 0, rushBest: 0, bestExam: 0, tickets: 0, quiet: 0 };
  const all: LockerStats = { level: 5, longestStreak: 30, labs: 4, subnets: 50, cards: 25, stops: 18, passes: 1, rushBest: 400, bestExam: 90, tickets: 10, quiet: 10 };
  it('starts empty, and everything can be unlocked', () => {
    expect(unlockedIds(zero)).toEqual([]);
    expect(unlockedIds(all)).toHaveLength(GEAR.length);
  });
  it('points at the item you are closest to', () => {
    expect(nextUnlock({ ...zero, subnets: 45 })?.id).toBe('wizard');
    expect(nextUnlock(all)).toBeNull();
  });
  it('surprise only uses what is unlocked, and changes something', () => {
    const some = { ...zero, labs: 1, stops: 1, quiet: 1 };
    const mine = unlockedIds(some);
    let now = BARE;
    for (let i = 0; i < 30; i++) {
      const next = surprise(some, now, seeded(i));
      expect(next).not.toEqual(now);
      for (const id of Object.values(next)) if (id) expect(mine).toContain(id);
      now = next;
    }
    expect(outfitFrom(toSaved(now))).toEqual(now);
  });
  it('every item goes in a known slot, and every paint has a color', () => {
    for (const g of GEAR) expect(SLOTS.map((s) => s.slot)).toContain(g.slot);
    for (const g of GEAR.filter((x) => x.slot === 'paint')) expect(PAINT[g.id]).toMatch(/^#/);
  });
});

describe('Quiet car scenery', () => {
  it('hills meet at the ends, so the strip loops without a jump', () => {
    const ys = hills(900, 200, 80, [[2, 20], [5, 9]], 1).match(/L[\d.]+ [\d.]+/g)!.map((p) => Number(p.split(' ')[1]));
    expect(Math.abs(ys[0] - ys[ys.length - 3])).toBeLessThan(0.2);
  });
  it('no tree is cut in half at the end of the strip', () => {
    const xs = pines(900, 180, 14, 5).match(/[ML]-?[\d.]+/g)!.map((p) => Number(p.slice(1)));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThanOrEqual(900);
  });
});
