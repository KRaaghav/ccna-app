// Turns quiz screen parameters into a concrete list of questions, plus the
// per-mode rules (timer, when feedback is shown, title).

import type { SQLiteDatabase } from 'expo-sqlite';
import { topicById } from '../data/blueprint';
import { getAnswerHistory, getBookmarkIds, getMastery, getMistakeIds, getQuestions, getQuestionStats } from './db';
import { buildDailyChallenge, buildWeakQuiz, buildWeightedQuiz, pickQuestions } from './quizBuilder';
import { buildSmartReview, dueReviews, topicStrengths } from './review';
import { dayKey } from './streak';
import { PausedQuiz } from './paused';
import { Question, QuizMode, Topic, TOPICS } from './types';

export interface QuizParams {
  mode: QuizMode;
  topic?: Topic;
  /** Study-map topic id, for quick checks. */
  ref?: string;
  count?: number;
  ids?: string[];
}

/** Full mock exam: 100 questions weighted like the real exam, 120 minutes. */
export const EXAM = { count: 100, seconds: 120 * 60 };
/** Section practice exam: 25 questions, 30 minutes. */
export const SECTION_EXAM = { count: 25, seconds: 30 * 60 };
export const QUICK_CHECK = 5;

export const MODE_TITLES: Record<QuizMode, string> = {
  topic: 'Topic Quiz',
  mixed: 'Mixed Quiz',
  exam: 'Full Mock Exam',
  section: 'Section Exam',
  quick: 'Quick Check',
  mistakes: 'Review Mistakes',
  bookmarks: 'Bookmarked',
  weak: 'Weak Spots',
  smart: 'Catch-up quiz',
  daily: 'Daily Challenge',
  placement: 'Placement Quiz',
};

/** Exam-style modes hide answers until the end, like the real test. */
export const hidesFeedback = (mode: QuizMode) => mode === 'exam' || mode === 'section';

/** Time limit in seconds, or null for untimed modes. */
export const timeLimit = (mode: QuizMode): number | null =>
  mode === 'exam' ? EXAM.seconds : mode === 'section' ? SECTION_EXAM.seconds : null;

export async function loadQuiz(db: SQLiteDatabase, p: QuizParams): Promise<Question[]> {
  if (p.ids) return getQuestions(db, { ids: p.ids });
  const count = p.count ?? 10;
  switch (p.mode) {
    case 'topic':
      return pickQuestions(await getQuestions(db, { topic: p.topic }), count);
    case 'section':
      return pickQuestions(await getQuestions(db, { topic: p.topic }), SECTION_EXAM.count);
    case 'quick': {
      const t = p.ref ? topicById(p.ref) : undefined;
      if (!t) return [];
      return pickQuestions(await getQuestions(db, { topic: t.section, subtopic: t.title }), QUICK_CHECK);
    }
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
    case 'smart': {
      const history = await getAnswerHistory(db);
      return buildSmartReview(await getQuestions(db), dueReviews(history), topicStrengths(history), new Set(history.map((h) => h.questionId)));
    }
    case 'daily':
      return buildDailyChallenge(await getQuestions(db), dayKey());
  }
}

/** Name of a paused quiz, e.g. "IP Services exam". */
export function pausedTitle(p: PausedQuiz): string {
  if (p.params.mode === 'section' && p.params.topic) return `${TOPICS[Number(p.params.topic) as Topic].name} exam`;
  if (p.params.mode === 'quick' && p.params.ref) return topicById(p.params.ref)?.title ?? MODE_TITLES.quick;
  return MODE_TITLES[p.params.mode];
}
