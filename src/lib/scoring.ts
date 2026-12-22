// Grading answers, topic breakdowns, mastery, readiness and XP/levels.

import { typoDistance } from './fuzzy';
import { AttemptRecord, Question, Topic, TOPIC_IDS, TOPICS, TopicScore, UserResponse } from './types';

/** "  255.255.255.0 " and "255.255.255.0" match; so do "Show Run" and "show run". */
export function normalizeFill(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

const sameSet = (a: number[], b: number[]) => {
  const sb = [...b].sort();
  return a.length === b.length && [...a].sort().every((v, i) => v === sb[i]);
};

const sameOrder = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

export function isCorrect(q: Question, response: UserResponse | null | undefined): boolean {
  if (response === null || response === undefined) return false;
  switch (q.type) {
    case 'single':
      return response === q.answer;
    case 'multi':
      return Array.isArray(response) && sameSet(response as number[], q.answer as number[]);
    case 'order':
    case 'match':
      return Array.isArray(response) && sameOrder(response as number[], q.answer as number[]);
    case 'fill': {
      const typed = Array.isArray(response) ? String(response[0] ?? '') : String(response);
      return (q.answer as string[]).some((a) => normalizeFill(a) === normalizeFill(typed)) || fillTypo(q, response) !== null;
    }
  }
}

/**
 * A typed answer that's right except for one small typo ("show vlan breif").
 * Only for word answers: numbers, addresses and masks must be exact.
 * Returns the correct spelling, or null if it isn't a near miss.
 */
export function fillTypo(q: Question, response: UserResponse | null | undefined): string | null {
  if (q.type !== 'fill' || response === null || response === undefined) return null;
  const typed = normalizeFill(Array.isArray(response) ? String(response[0] ?? '') : String(response));
  for (const a of q.answer as string[]) {
    const want = normalizeFill(a);
    if (want === typed || /\d/.test(want) || want.length < 5) continue;
    if (typoDistance(typed, want, 1) <= 1) return a;
  }
  return null;
}

/** Human-readable correct answer for the feedback panel. */
export function formatAnswer(q: Question): string {
  switch (q.type) {
    case 'single':
      return q.options[q.answer as number];
    case 'multi':
      return (q.answer as number[]).map((i) => q.options[i]).join(' • ');
    case 'order':
      return (q.answer as number[]).map((i, n) => `${n + 1}. ${q.options[i]}`).join('\n');
    case 'match':
      return q.options.map((o, i) => `${o} → ${q.matchTargets?.[(q.answer as number[])[i]]}`).join('\n');
    case 'fill':
      return (q.answer as string[])[0];
  }
}

export function topicBreakdown(attempts: Pick<AttemptRecord, 'topic' | 'correct'>[]): TopicScore[] {
  return TOPIC_IDS.map((topic) => {
    const t = attempts.filter((a) => a.topic === topic);
    return { topic, correct: t.filter((a) => a.correct).length, total: t.length };
  }).filter((s) => s.total > 0);
}

/**
 * Splits `total` questions across topics by exam weight using the
 * largest-remainder method so the counts always add up exactly.
 * 100 → { 1: 20, 2: 20, 3: 25, 4: 10, 5: 15, 6: 10 }.
 */
export function weightedCounts(total: number): Record<Topic, number> {
  const raw = TOPIC_IDS.map((t) => ({ t, exact: total * TOPICS[t].weight }));
  const out = {} as Record<Topic, number>;
  raw.forEach((r) => (out[r.t] = Math.floor(r.exact)));
  let left = total - raw.reduce((s, r) => s + Math.floor(r.exact), 0);
  raw
    .slice()
    .sort((a, b) => b.exact - Math.floor(b.exact) - (a.exact - Math.floor(a.exact)))
    .forEach((r) => {
      if (left > 0) {
        out[r.t]++;
        left--;
      }
    });
  return out;
}

/**
 * Mastery 0-1 for a topic: accuracy over the most recent 20 answers, scaled
 * down until you've answered at least 20 (so 2/2 correct isn't "mastered").
 */
export function topicMastery(recent: boolean[]): number {
  const window = recent.slice(0, 20);
  if (window.length === 0) return 0;
  const acc = window.filter(Boolean).length / window.length;
  return acc * Math.min(1, window.length / 20);
}

export const MASTERED = 0.85;

/**
 * Readiness 0-100. With full exams: weighted average of the last three
 * (newest counts most). Without: weighted topic mastery, capped at 70 so you
 * still need to sit a full exam to look "ready".
 */
export function readinessScore(examPercents: number[], mastery: Record<Topic, number>): number {
  if (examPercents.length > 0) {
    const recent = examPercents.slice(0, 3);
    const weights = [0.5, 0.3, 0.2].slice(0, recent.length);
    const wSum = weights.reduce((a, b) => a + b, 0);
    return Math.round(recent.reduce((s, p, i) => s + p * weights[i], 0) / wSum);
  }
  const weighted = TOPIC_IDS.reduce((s, t) => s + (mastery[t] ?? 0) * TOPICS[t].weight, 0);
  return Math.round(Math.min(70, weighted * 100));
}

// ---------- XP and levels ----------

export function xpForAnswer(correct: boolean, difficulty: number): number {
  return correct ? 5 + 5 * difficulty : 2; // still reward trying
}

export const XP = {
  subnetCorrect: 10,
  flashcard: 2,
  dailyChallenge: 50,
  examFinished: 100,
  labComplete: 75,
  pomodoro: 25,
} as const;

/** Level n → n+1 costs 100 + 50·(n−1) XP. */
export function levelInfo(xp: number): { level: number; into: number; needed: number } {
  let level = 1;
  let remaining = Math.max(0, xp);
  for (;;) {
    const needed = 100 + 50 * (level - 1);
    if (remaining < needed) return { level, into: remaining, needed };
    remaining -= needed;
    level++;
  }
}

/** Full exam pass mark: Cisco doesn't publish one; ~82.5% is a common study target. */
export const PASS_PERCENT = 82;
