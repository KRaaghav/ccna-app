// A quiz you left halfway. Saved after every answer, so closing the app never
// loses an exam. One is kept per kind, so a quick quiz can't replace a paused mock exam.

import { AttemptRecord, Question, QuizMode } from './types';

export type PausedSlot = 'exam' | 'section' | 'quiz';

export interface PausedQuiz {
  v: 1;
  /** Route params to open the same quiz again. */
  params: { mode: QuizMode; topic?: string; ref?: string };
  questionIds: string[];
  attempts: AttemptRecord[];
  /** Time already used, so an exam clock carries on from where it stopped. */
  elapsedMs: number;
  savedAt: number;
}

export const slotFor = (mode: QuizMode): PausedSlot => (mode === 'exam' || mode === 'section' ? mode : 'quiz');

/** Reads a saved quiz, or null if it's missing, damaged or has nothing to continue. */
export function parsePaused(json: string | null): PausedQuiz | null {
  if (!json) return null;
  try {
    const p = JSON.parse(json) as PausedQuiz;
    if (p?.v !== 1 || !p.params?.mode || !Array.isArray(p.questionIds) || !Array.isArray(p.attempts)) return null;
    return p.questionIds.length && p.attempts.length ? p : null;
  } catch {
    return null;
  }
}

/** Matches saved answers to the questions that still exist and finds where to continue. */
export function restore(p: PausedQuiz, questions: Question[]): { attempts: AttemptRecord[]; index: number; done: boolean } {
  const ids = new Set(questions.map((q) => q.id));
  const attempts = p.attempts.filter((a) => ids.has(a.questionId));
  const done = attempts.length >= questions.length;
  return { attempts, index: done ? Math.max(0, questions.length - 1) : attempts.length, done };
}
