// Smart Review: brings missed questions back after a few days, and fills the
// rest of the session from your weakest topics.

import { TOPICS_MAP } from '../data/blueprint';
import { Rng, shuffle } from './random';
import { DAY_MS } from './srs';
import { Question, TOPICS } from './types';

export interface PastAnswer {
  questionId: string;
  correct: boolean;
  at: number;
}

/** Days to wait after a miss, then after each right answer in a row. Four in a row and it's done. */
export const REVIEW_DAYS = [1, 3, 7, 21] as const;
export const SMART = { size: 15, maxReviews: 9, perTopic: 2 };

/** Questions you've missed that are ready to come back, longest overdue first. `answers` is oldest first. */
export function dueReviews(answers: PastAnswer[], now = Date.now()): string[] {
  const state = new Map<string, { streak: number; at: number }>();
  for (const a of answers) {
    const s = state.get(a.questionId);
    if (!a.correct) state.set(a.questionId, { streak: 0, at: a.at });
    else if (s) state.set(a.questionId, { streak: s.streak + 1, at: a.at });
  }
  return [...state.entries()]
    .filter(([, s]) => s.streak < REVIEW_DAYS.length)
    .map(([id, s]) => ({ id, due: s.at + REVIEW_DAYS[s.streak] * DAY_MS }))
    .filter((x) => x.due <= now)
    .sort((a, b) => a.due - b.due)
    .map((x) => x.id);
}

export interface TopicStrength {
  id: string;
  /** 0-1, or null if you've never answered anything on it. */
  strength: number | null;
  answered: number;
}

const RECENT = 10;
/** Fewer answers than this can't count as full strength yet. */
const ENOUGH = 5;

/** Strength per study topic from its last 10 answers. `answers` is oldest first. */
export function topicStrengths(answers: { topic: number; subtopic: string; correct: boolean }[]): TopicStrength[] {
  const by = new Map<string, boolean[]>();
  for (const a of answers) {
    const k = `${a.topic}|${a.subtopic}`;
    const list = by.get(k);
    if (list) list.push(a.correct);
    else by.set(k, [a.correct]);
  }
  return TOPICS_MAP.map((t) => {
    const all = by.get(`${t.section}|${t.title}`) ?? [];
    const last = all.slice(-RECENT);
    return { id: t.id, answered: all.length, strength: last.length ? last.filter(Boolean).length / Math.max(ENOUGH, last.length) : null };
  });
}

/** Topics that would raise your exam score most, best first: weak ones in heavy sections. */
export function topicsToStudy(strengths: TopicStrength[]): string[] {
  const byId = new Map(strengths.map((s) => [s.id, s]));
  return TOPICS_MAP.map((t) => {
    const inSection = TOPICS_MAP.filter((x) => x.section === t.section).length;
    return { id: t.id, gain: ((1 - (byId.get(t.id)?.strength ?? 0)) * TOPICS[t.section].weight) / inSection };
  })
    .sort((a, b) => b.gain - a.gain)
    .map((x) => x.id);
}

/** Due reviews first, then weak topics (questions you haven't seen before the ones you have). */
export function buildSmartReview(pool: Question[], due: string[], strengths: TopicStrength[], seen: Set<string>, rng: Rng = Math.random): Question[] {
  const byId = new Map(pool.map((q) => [q.id, q]));
  const reviews = due.flatMap((id) => byId.get(id) ?? []).slice(0, SMART.maxReviews);
  const used = new Set(reviews.map((q) => q.id));
  const out = [...reviews];
  for (const id of topicsToStudy(strengths)) {
    if (out.length >= SMART.size) break;
    const t = TOPICS_MAP.find((x) => x.id === id)!;
    const options = shuffle(pool.filter((q) => q.topic === t.section && q.subtopic === t.title && !used.has(q.id)), rng);
    const fresh = [...options.filter((q) => !seen.has(q.id)), ...options.filter((q) => seen.has(q.id))];
    for (const q of fresh.slice(0, Math.min(SMART.perTopic, SMART.size - out.length))) {
      used.add(q.id);
      out.push(q);
    }
  }
  return [...shuffle(reviews, rng), ...shuffle(out.slice(reviews.length), rng)];
}
