// Picks which questions go into a quiz. Pure functions so they can be tested
// without a database.

import { pick, Rng, seeded, shuffle } from './random';
import { weightedCounts } from './scoring';
import { Question, Topic, TOPIC_IDS } from './types';

/** Random questions, optionally limited to one topic. */
export function pickQuestions(pool: Question[], count: number, rng: Rng = Math.random): Question[] {
  return shuffle(pool, rng).slice(0, count);
}

/**
 * Exam-style draw weighted by the official topic percentages. If a topic
 * doesn't have enough questions yet, the shortfall is filled from the others
 * so you still get `count` questions (as long as the bank is big enough).
 */
export function buildWeightedQuiz(pool: Question[], count: number, rng: Rng = Math.random): Question[] {
  const counts = weightedCounts(count);
  const chosen: Question[] = [];
  const used = new Set<string>();
  for (const t of TOPIC_IDS) {
    const take = shuffle(pool.filter((q) => q.topic === t), rng).slice(0, counts[t]);
    take.forEach((q) => used.add(q.id));
    chosen.push(...take);
  }
  if (chosen.length < count) {
    chosen.push(...shuffle(pool.filter((q) => !used.has(q.id)), rng).slice(0, count - chosen.length));
  }
  return shuffle(chosen, rng);
}

/**
 * The order to show a question's choices in. The bank often lists the right
 * answer first, so choices are always mixed before anyone sees them.
 */
export const choiceOrder = (q: Pick<Question, 'options'>, rng: Rng = Math.random): number[] => shuffle(q.options.map((_, i) => i), rng);

/** The same question with its choices mixed and its answer moved to match. */
export function mixChoices(q: Question, rng: Rng = Math.random): Question {
  if (q.type !== 'single') return q;
  const order = choiceOrder(q, rng);
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer as number) };
}

export interface QuestionStat {
  questionId: string;
  wrong: number;
  right: number;
}

/**
 * Weak-spot quiz: half from the most-missed questions, half from your two
 * weakest topics (topics you haven't tried count as weak).
 */
export function buildWeakQuiz(
  pool: Question[],
  stats: QuestionStat[],
  mastery: Record<Topic, number>,
  count: number,
  rng: Rng = Math.random,
): Question[] {
  const byId = new Map(pool.map((q) => [q.id, q]));
  const missed = stats
    .filter((s) => s.wrong > 0 && byId.has(s.questionId))
    .sort((a, b) => b.wrong - b.right - (a.wrong - a.right))
    .slice(0, Math.ceil(count / 2))
    .map((s) => byId.get(s.questionId)!);
  const weakTopics = weakestTopics(mastery, 2);
  const used = new Set(missed.map((q) => q.id));
  const fromTopics = shuffle(
    pool.filter((q) => weakTopics.includes(q.topic) && !used.has(q.id)),
    rng,
  ).slice(0, count - missed.length);
  const result = [...missed, ...fromTopics];
  if (result.length < count) {
    const ids = new Set(result.map((q) => q.id));
    result.push(...shuffle(pool.filter((q) => !ids.has(q.id)), rng).slice(0, count - result.length));
  }
  return shuffle(result, rng);
}

export function weakestTopics(mastery: Record<Topic, number>, n: number): Topic[] {
  return TOPIC_IDS.slice()
    .sort((a, b) => (mastery[a] ?? 0) - (mastery[b] ?? 0))
    .slice(0, n);
}

/** Turns "2026-12-21" into a number so everyone gets the same daily challenge that day. */
export function dateSeed(day: string): number {
  let h = 2166136261;
  for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Daily challenge: 5 questions from 5 different topics, the same for the whole day. */
export function buildDailyChallenge(pool: Question[], day: string): Question[] {
  const rng = seeded(dateSeed(day));
  const topics = shuffle(TOPIC_IDS, rng).slice(0, 5);
  const out: Question[] = [];
  for (const t of topics) {
    const options = pool.filter((q) => q.topic === t && !out.includes(q));
    if (options.length) out.push(pick(options, rng));
  }
  return out;
}
