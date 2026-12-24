// Mock exams A, B, C and D at three levels. Each one is fixed, so you can take
// it again and compare, and the four at one level share as few questions as possible.

import { Rng, seeded, shuffle } from './random';
import { weightedCounts } from './scoring';
import { Question, Topic, TOPIC_IDS } from './types';

export type Level = 'easier' | 'like' | 'harder';
/** "mix" is a new random exam every time. */
export type Form = 'A' | 'B' | 'C' | 'D' | 'mix';
export const FORMS: Form[] = ['A', 'B', 'C', 'D'];

export const LEVELS: Record<Level, { title: string; body: string; /** Share of easy, medium and hard questions. */ mix: [number, number, number] }> = {
  easier: { title: 'Easier than the CCNA', body: 'Mostly definitions and single-step questions. Good for a first try. Doesn’t count toward your readiness.', mix: [0.45, 0.5, 0.05] },
  like: { title: 'Like the CCNA', body: 'Our closest match to the real exam: a mix of facts, configuration and troubleshooting.', mix: [0.2, 0.5, 0.3] },
  harder: { title: 'Harder than the CCNA', body: 'Mostly multi-step problems with router output to read. If you pass this one, the real exam should feel easier.', mix: [0, 0.3, 0.7] },
};
export const LEVEL_IDS = Object.keys(LEVELS) as Level[];

/** "Exam B, harder than the CCNA" */
export function examTitle(ref: string | null | undefined): string {
  const e = parseExamRef(ref);
  if (!e) return 'Full mock exam';
  return e.form === 'mix' ? 'Random mock exam' : `Mock exam ${e.form}`;
}

export const examRef = (form: Form, level: Level) => `${form}-${level}`;
export function parseExamRef(ref: string | null | undefined): { form: Form; level: Level } | null {
  const [form, level] = (ref ?? '').split('-');
  return [...FORMS, 'mix'].includes(form as Form) && level in LEVELS ? { form: form as Form, level: level as Level } : null;
}
/** Easier exams would make you look more ready than you are. */
export const countsForReadiness = (ref: string | null) => parseExamRef(ref)?.level !== 'easier';

/** Scenario questions from one template look alike, so they count as a family. */
export const familyOf = (id: string) => (id.startsWith('g-') ? id.replace(/-\d+$/, '') : id);

/** Keeps one random question per family, so a short quiz never feels repetitive. */
export function onePerFamily(pool: Question[], rng: Rng = Math.random): Question[] {
  const seen = new Set<string>();
  return shuffle(pool, rng).filter((q) => {
    const f = familyOf(q.id);
    return seen.has(f) ? false : !!seen.add(f);
  });
}

/** `count` questions from `pool` in the level's mix, least-used first. Falls back to the nearest difficulty. */
export function drawLevel(pool: Question[], count: number, level: Level, rng: Rng = Math.random, used = new Map<string, number>(), perFamily = 1): Question[] {
  const { mix } = LEVELS[level];
  const want = [Math.round(count * mix[0]), 0, Math.round(count * mix[2])];
  want[1] = count - want[0] - want[2];
  const mixed = shuffle(pool, rng);
  const out: Question[] = [];
  const families = new Map<string, number>();
  const take = (n: number, rank: (q: Question) => number, repeatFamily = false) => {
    const order = mixed.filter((q) => !out.includes(q)).sort((a, b) => rank(a) - rank(b));
    for (const q of order) {
      if (n <= 0) break;
      const f = familyOf(q.id);
      if ((families.get(f) ?? 0) >= perFamily && !repeatFamily) continue;
      families.set(f, (families.get(f) ?? 0) + 1);
      out.push(q);
      n--;
    }
    return n;
  };
  let left = 0;
  // Hardest first when the level is hard, so the scarce ones go where they matter.
  for (const d of level === 'easier' ? [1, 2, 3] : [3, 2, 1]) left += take(want[d - 1], (q) => (used.get(q.id) ?? 0) * 1 + Math.abs(q.difficulty - d) * 3);
  if (left) take(left, (q) => used.get(q.id) ?? 0, true);
  return out;
}

/** A whole exam weighted like the CCNA. */
export function drawExam(pool: Question[], count: number, level: Level, rng: Rng = Math.random, used?: Map<string, number>): Question[] {
  const counts = weightedCounts(count);
  return shuffle(TOPIC_IDS.flatMap((t: Topic) => drawLevel(pool.filter((q) => q.topic === t), counts[t], level, rng, used, count >= 50 ? 2 : 1)), rng);
}

/** Exam A, B, C or D: always the same questions for the same bank. "mix" is random. */
export function buildMockExam(bank: Question[], form: Form, level: Level, count = 100): Question[] {
  if (form === 'mix') return drawExam(bank, count, level);
  const pool = [...bank].sort((a, b) => (a.id < b.id ? -1 : 1));
  const rng = seeded(1000 + LEVEL_IDS.indexOf(level));
  const used = new Map<string, number>();
  for (const f of FORMS) {
    const exam = drawExam(pool, count, level, rng, used);
    if (f === form) return exam;
    exam.forEach((q) => used.set(q.id, (used.get(q.id) ?? 0) + 1));
  }
  return [];
}
