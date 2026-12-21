// Turns quiz screen parameters into a concrete list of questions.

import type { SQLiteDatabase } from 'expo-sqlite';
import { getBookmarkIds, getMastery, getMistakeIds, getQuestions, getQuestionStats } from './db';
import { buildDailyChallenge, buildWeakQuiz, buildWeightedQuiz, pickQuestions } from './quizBuilder';
import { dayKey } from './streak';
import { Question, QuizMode, Topic } from './types';

export interface QuizParams {
  mode: QuizMode;
  topic?: Topic;
  count?: number;
  ids?: string[];
}

export const EXAM = { count: 100, seconds: 120 * 60 };

export const MODE_TITLES: Record<QuizMode, string> = {
  topic: 'Topic Quiz',
  mixed: 'Mixed Quiz',
  exam: 'Full Exam',
  mistakes: 'Review Mistakes',
  bookmarks: 'Bookmarked',
  weak: 'Weak Spots',
  daily: 'Daily Challenge',
  placement: 'Placement Quiz',
};

/** Modes that hide the answer until the end, like the real exam. */
export const hidesFeedback = (mode: QuizMode) => mode === 'exam';

export async function loadQuiz(db: SQLiteDatabase, p: QuizParams): Promise<Question[]> {
  if (p.ids) return getQuestions(db, { ids: p.ids });
  const count = p.count ?? 10;
  switch (p.mode) {
    case 'topic':
      return pickQuestions(await getQuestions(db, { topic: p.topic }), count);
    case 'mixed':
    case 'placement':
      return buildWeightedQuiz(await getQuestions(db), count);
    case 'exam':
      return buildWeightedQuiz(await getQuestions(db), EXAM.count);
    case 'mistakes':
      return pickQuestions(await getQuestions(db, { ids: await getMistakeIds(db) }), count);
    case 'bookmarks':
      return getQuestions(db, { ids: await getBookmarkIds(db) });
    case 'weak':
      return buildWeakQuiz(await getQuestions(db), await getQuestionStats(db), await getMastery(db), count);
    case 'daily':
      return buildDailyChallenge(await getQuestions(db), dayKey());
  }
}
