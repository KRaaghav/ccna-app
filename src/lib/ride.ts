// A topic lesson as a short train ride: key points one at a time, with a real
// question from the bank after every second point and at the end.

import { StudyTopic } from '../data/blueprint';
import { Rng, shuffle } from './random';
import { Question } from './types';

export type RideStep = { kind: 'point'; index: number; title: string | null; text: string } | { kind: 'check'; question: Question };

const POINTS_PER_CHECK = 2;

/** "Router ID: manual first" → a heading and its detail. Null heading if there's no short lead-in. */
export function splitPoint(p: string): { title: string | null; text: string } {
  const i = p.indexOf(': ');
  if (i < 2 || i > 34 || /[.;(]/.test(p.slice(0, i))) return { title: null, text: p };
  const rest = p.slice(i + 2);
  return { title: p.slice(0, i), text: rest[0].toUpperCase() + rest.slice(1) };
}

export function buildRide(topic: StudyTopic, questions: Question[], rng: Rng = Math.random): RideStep[] {
  // Only quick one-tap questions, easiest first, so checks don't break the flow.
  const pool = shuffle(questions.filter((q) => q.type === 'single' && !q.exhibit), rng).sort((a, b) => a.difficulty - b.difficulty);
  const steps: RideStep[] = [];
  topic.keyPoints.forEach((p, i) => {
    steps.push({ kind: 'point', index: i, ...splitPoint(p) });
    const last = i === topic.keyPoints.length - 1;
    if ((i + 1) % POINTS_PER_CHECK === 0 || last) {
      const question = pool.shift();
      if (question) steps.push({ kind: 'check', question });
    }
  });
  return steps;
}

export const RIDE_XP = { first: 25, again: 5 } as const;
