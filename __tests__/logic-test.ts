import { earnedBadgeIds, BadgeStats } from '../src/lib/badges';
import { buildDailyChallenge, buildWeakQuiz, buildWeightedQuiz, weakestTopics } from '../src/lib/quizBuilder';
import { seeded } from '../src/lib/random';
import {
  formatAnswer,
  isCorrect,
  levelInfo,
  readinessScore,
  topicBreakdown,
  topicMastery,
  weightedCounts,
  xpForAnswer,
} from '../src/lib/scoring';
import { DAY_MS, intervalLabel, isDue, isLearned, newCardState, pickSession, QUALITY, review, SESSION, sortCards } from '../src/lib/srs';
import { addDays, currentStreak, daysBetween, earnsFreeze, freezesToApply, longestStreak } from '../src/lib/streak';
import { buildStudyPlan } from '../src/lib/studyPlan';
import { dailyChallenges, subnetDifficultyForDay, topicOfTheDay } from '../src/lib/daily';
import { EXAM, hidesFeedback, MODE_TITLES, SECTION_EXAM, timeLimit } from '../src/lib/quizSession';
import { Question, QuizMode, Topic } from '../src/lib/types';

const q = (over: Partial<Question>): Question => ({
  id: 'x',
  topic: 1,
  subtopic: 's',
  type: 'single',
  question: '?',
  options: ['a', 'b', 'c', 'd'],
  answer: 0,
  explanation: '',
  difficulty: 1,
  source: 'original',
  ...over,
});

const zeroMastery: Record<Topic, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

describe('isCorrect', () => {
  it('grades single answer', () => {
    expect(isCorrect(q({ answer: 2 }), 2)).toBe(true);
    expect(isCorrect(q({ answer: 2 }), 1)).toBe(false);
    expect(isCorrect(q({ answer: 2 }), null)).toBe(false);
  });
  it('grades multi answer regardless of order', () => {
    const m = q({ type: 'multi', answer: [0, 3] });
    expect(isCorrect(m, [3, 0])).toBe(true);
    expect(isCorrect(m, [0])).toBe(false);
    expect(isCorrect(m, [0, 1, 3])).toBe(false);
  });
  it('grades order and match exactly', () => {
    const o = q({ type: 'order', answer: [2, 0, 1] });
    expect(isCorrect(o, [2, 0, 1])).toBe(true);
    expect(isCorrect(o, [0, 2, 1])).toBe(false);
    const m = q({ type: 'match', options: ['a', 'b'], matchTargets: ['x', 'y'], answer: [1, 0] });
    expect(isCorrect(m, [1, 0])).toBe(true);
    expect(isCorrect(m, [0, 1])).toBe(false);
  });
  it('grades fill-in leniently on case and spaces', () => {
    const f = q({ type: 'fill', answer: ['show ip route', 'sh ip route'] });
    expect(isCorrect(f, ['  Show  IP route '])).toBe(true);
    expect(isCorrect(f, ['sh ip route'])).toBe(true);
    expect(isCorrect(f, ['show route'])).toBe(false);
  });
  it('formats answers', () => {
    expect(formatAnswer(q({ answer: 1 }))).toBe('b');
    expect(formatAnswer(q({ type: 'multi', answer: [0, 2] }))).toBe('a • c');
    expect(formatAnswer(q({ type: 'match', options: ['a', 'b'], matchTargets: ['x', 'y'], answer: [1, 0] }))).toBe('a → y\nb → x');
  });
});

describe('weights and breakdown', () => {
  it('splits 100 questions exactly by the official weights', () => {
    expect(weightedCounts(100)).toEqual({ 1: 20, 2: 20, 3: 25, 4: 10, 5: 15, 6: 10 });
  });
  it('always sums to the requested total', () => {
    for (const n of [1, 7, 10, 25, 33, 50, 99]) {
      expect(Object.values(weightedCounts(n)).reduce((a, b) => a + b, 0)).toBe(n);
    }
  });
  it('breaks down by topic', () => {
    expect(
      topicBreakdown([
        { topic: 1, correct: true },
        { topic: 1, correct: false },
        { topic: 3, correct: true },
      ]),
    ).toEqual([
      { topic: 1, correct: 1, total: 2 },
      { topic: 3, correct: 1, total: 1 },
    ]);
  });
});

describe('mastery, readiness, XP', () => {
  it('needs volume before mastery is high', () => {
    expect(topicMastery([])).toBe(0);
    expect(topicMastery([true, true])).toBeCloseTo(0.1);
    expect(topicMastery(Array(20).fill(true))).toBe(1);
    expect(topicMastery([...Array(15).fill(true), ...Array(5).fill(false)])).toBe(0.75);
  });
  it('uses recent exams when available', () => {
    expect(readinessScore([90], zeroMastery)).toBe(90);
    expect(readinessScore([90, 80, 70], zeroMastery)).toBe(83);
  });
  it('caps readiness without a full exam', () => {
    expect(readinessScore([], { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 })).toBe(70);
    expect(readinessScore([], zeroMastery)).toBe(0);
  });
  it('levels up on a growing curve', () => {
    expect(levelInfo(0)).toEqual({ level: 1, into: 0, needed: 100 });
    expect(levelInfo(100)).toEqual({ level: 2, into: 0, needed: 150 });
    expect(levelInfo(260)).toEqual({ level: 3, into: 10, needed: 200 });
    expect(xpForAnswer(true, 3)).toBe(20);
    expect(xpForAnswer(false, 3)).toBe(2);
  });
});

describe('SM-2', () => {
  const now = 1_000_000;
  it('schedules 1 day, 6 days, then grows by ease', () => {
    let s = newCardState('c', now);
    expect(isDue(s, now)).toBe(true);
    s = review(s, QUALITY.KNOW, now);
    expect(s.interval).toBe(1);
    expect(s.due).toBe(now + DAY_MS);
    s = review(s, QUALITY.KNOW, now);
    expect(s.interval).toBe(6);
    expect(isLearned(s)).toBe(true);
    s = review(s, QUALITY.KNOW, now);
    expect(s.interval).toBe(Math.round(6 * s.ease));
  });
  it('resets on a miss and lowers ease, but never below 1.3', () => {
    let s = review(review(newCardState('c', now), QUALITY.KNOW, now), QUALITY.KNOW, now);
    s = review(s, QUALITY.AGAIN, now);
    expect(s.reps).toBe(0);
    expect(s.due).toBe(now + 60_000);
    for (let i = 0; i < 20; i++) s = review(s, QUALITY.AGAIN, now);
    expect(s.ease).toBe(1.3);
  });
});

describe('streaks', () => {
  const set = (...d: string[]) => new Set(d);
  it('does date math across months', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2026-12-25', '2027-01-01')).toBe(7);
  });
  it('counts a streak ending today or yesterday', () => {
    expect(currentStreak(set('2026-12-19', '2026-12-20', '2026-12-21'), '2026-12-21')).toBe(3);
    expect(currentStreak(set('2026-12-19', '2026-12-20'), '2026-12-21')).toBe(2);
    expect(currentStreak(set('2026-12-18', '2026-12-19'), '2026-12-21')).toBe(0);
  });
  it('finds the longest streak', () => {
    expect(longestStreak(set('2026-01-01', '2026-01-02', '2026-01-05', '2026-01-06', '2026-01-07'))).toBe(3);
  });
  it('applies freezes only when they cover the whole gap', () => {
    const covered = set('2026-12-17', '2026-12-18');
    expect(freezesToApply(covered, '2026-12-20', 1)).toEqual(['2026-12-19']);
    expect(freezesToApply(covered, '2026-12-21', 1)).toEqual([]);
    expect(freezesToApply(covered, '2026-12-21', 2)).toEqual(['2026-12-19', '2026-12-20']);
    expect(freezesToApply(covered, '2026-12-19', 2)).toEqual([]);
    expect(earnsFreeze(7)).toBe(true);
    expect(earnsFreeze(8)).toBe(false);
  });
});

describe('quiz builder', () => {
  const pool: Question[] = [];
  for (let t = 1; t <= 6; t++) for (let i = 0; i < 30; i++) pool.push(q({ id: `t${t}-${i}`, topic: t as Topic }));

  it('builds a weighted exam with no duplicates', () => {
    const exam = buildWeightedQuiz(pool, 100, seeded(1));
    expect(exam).toHaveLength(100);
    expect(new Set(exam.map((x) => x.id)).size).toBe(100);
    expect(exam.filter((x) => x.topic === 3)).toHaveLength(25);
  });

  it('fills shortfalls from other topics', () => {
    const small = pool.filter((x) => x.topic !== 3 || x.id.endsWith('-0'));
    expect(buildWeightedQuiz(small, 100, seeded(2))).toHaveLength(100);
  });

  it('prioritises missed questions and weak topics', () => {
    const mastery = { 1: 0.9, 2: 0.9, 3: 0.9, 4: 0.1, 5: 0.2, 6: 0.9 } as Record<Topic, number>;
    expect(weakestTopics(mastery, 2)).toEqual([4, 5]);
    const quiz = buildWeakQuiz(pool, [{ questionId: 't1-5', wrong: 3, right: 0 }], mastery, 10, seeded(3));
    expect(quiz).toHaveLength(10);
    expect(quiz.some((x) => x.id === 't1-5')).toBe(true);
    expect(quiz.filter((x) => x.topic === 4 || x.topic === 5).length).toBe(9);
  });

  it('gives the same daily challenge all day, different tomorrow', () => {
    const a = buildDailyChallenge(pool, '2026-12-21').map((x) => x.id);
    expect(a).toHaveLength(5);
    expect(buildDailyChallenge(pool, '2026-12-21').map((x) => x.id)).toEqual(a);
    expect(buildDailyChallenge(pool, '2026-12-22').map((x) => x.id)).not.toEqual(a);
  });
});

describe('badges and plan', () => {
  it('awards badges from stats', () => {
    const s: BadgeStats = {
      questionsAnswered: 1,
      fullExams: 1,
      bestExamPercent: 70,
      longestStreak: 7,
      subnetsSolved: 100,
      cardsLearned: 0,
      labsCompleted: 0,
      ticketsFixed: 0,
      mastery: { ...zeroMastery, 3: 0.9 },
      dailyChallenges: 0,
      studyMinutes: 0,
      dailySweeps: 0,
    };
    expect(earnedBadgeIds(s).sort()).toEqual(['first-exam', 'first-q', 'master-3', 'streak-7', 'subnet-100']);
  });

  it('plans weeks up to the exam and focuses weak topics first', () => {
    const plan = buildStudyPlan('2026-12-21', '2027-02-01', 6, { 1: 0.9, 2: 0.9, 3: 0.1, 4: 0.9, 5: 0.9, 6: 0.9 });
    expect(plan.weeksLeft).toBe(6);
    expect(plan.weeks).toHaveLength(6);
    expect(plan.weeks[0].focus[0]).toBe(3);
    expect(plan.weeks[5].tasks[0]).toMatch(/full exams/);
  });

  it('handles an exam that is very close', () => {
    const plan = buildStudyPlan('2026-12-21', '2026-12-23', 10, zeroMastery);
    expect(plan.weeks).toHaveLength(1);
  });
});

describe('interval labels', () => {
  it('formats the time until the next review', () => {
    const now = 0;
    expect(intervalLabel({ cardId: 'c', ease: 2.5, interval: 0, reps: 0, due: 60_000 }, now)).toBe('1m');
    expect(intervalLabel({ cardId: 'c', ease: 2.5, interval: 1, reps: 1, due: DAY_MS }, now)).toBe('1d');
    expect(intervalLabel({ cardId: 'c', ease: 2.5, interval: 6, reps: 2, due: 6 * DAY_MS }, now)).toBe('6d');
    expect(intervalLabel({ cardId: 'c', ease: 2.5, interval: 21, reps: 3, due: 21 * DAY_MS }, now)).toBe('3w');
    expect(intervalLabel({ cardId: 'c', ease: 2.5, interval: 90, reps: 4, due: 90 * DAY_MS }, now)).toBe('3mo');
  });
});

describe('quiz modes', () => {
  it('exam-style modes hide answers and are timed', () => {
    expect(hidesFeedback('exam')).toBe(true);
    expect(hidesFeedback('section')).toBe(true);
    expect(hidesFeedback('quick')).toBe(false);
    expect(timeLimit('exam')).toBe(EXAM.seconds);
    expect(timeLimit('section')).toBe(SECTION_EXAM.seconds);
    expect(timeLimit('mixed')).toBeNull();
  });
  it('every mode has a title', () => {
    for (const m of ['topic', 'mixed', 'exam', 'section', 'quick', 'mistakes', 'bookmarks', 'weak', 'daily', 'placement'] as QuizMode[]) {
      expect(MODE_TITLES[m]).toBeTruthy();
    }
  });
});

describe('daily challenges', () => {
  it('picks the same topic all day and rotates difficulty by weekday', () => {
    expect(topicOfTheDay('2026-12-21').id).toBe(topicOfTheDay('2026-12-21').id);
    expect(subnetDifficultyForDay('2026-12-21')).toBe('easy'); // Monday
    expect(subnetDifficultyForDay('2026-12-23')).toBe('medium'); // Wednesday
    expect(subnetDifficultyForDay('2026-12-26')).toBe('hard'); // Saturday
  });
  it('tracks progress toward each challenge', () => {
    const c = dailyChallenges('2026-12-21', { quizDone: true, subnetsSolved: 3, cardsReviewed: 20, topicChecked: false });
    expect(c.map((x) => x.done)).toEqual([true, false, true, false]);
    expect(c[1].progress).toBe(3);
    expect(c[2].progress).toBe(15);
  });
});

describe('typed answers forgive small typos', () => {
  const { isCorrect, fillTypo } = require('../src/lib/scoring');
  const cmd = { id: 'x', topic: 2, subtopic: 's', type: 'fill', question: 'q', options: [], answer: ['show vlan brief'], explanation: '', difficulty: 1 };
  const num = { ...cmd, answer: ['255.255.255.192'] };
  it('accepts one typo in a word answer and says the right spelling', () => {
    expect(isCorrect(cmd, ['show vlan breif'])).toBe(true);
    expect(fillTypo(cmd, ['show vlan breif'])).toBe('show vlan brief');
    expect(fillTypo(cmd, ['show vlan brief'])).toBeNull();
  });
  it('still needs numbers and big mistakes to be right', () => {
    expect(isCorrect(num, ['255.255.255.129'])).toBe(false);
    expect(isCorrect(cmd, ['show ip route'])).toBe(false);
  });
});

describe('flashcard sessions', () => {
  const now = 1_000_000_000;
  const cards = Array.from({ length: 100 }, (_, i) => ({ id: `c${i}` }));
  const states = new Map(cards.slice(0, 12).map((c, i) => [c.id, { ...newCardState(c.id, now), reps: 1, due: now - (i + 1) * DAY_MS }]));
  states.set('c20', { ...newCardState('c20', now), reps: 1, due: now + DAY_MS });

  it('shows every due review before any new card', () => {
    const s = pickSession(cards, states, SESSION.fresh, now);
    expect(s).toHaveLength(22);
    expect(s.slice(0, 12).every((c) => states.has(c.id))).toBe(true);
    expect(s.slice(12).every((c) => !states.has(c.id))).toBe(true);
    expect(s.map((c) => c.id)).not.toContain('c20');
  });
  it('keeps the most overdue when there are too many reviews', () => {
    const many = new Map(cards.map((c, i) => [c.id, { ...newCardState(c.id, now), reps: 1, due: now - i * DAY_MS }]));
    const s = pickSession(cards, many, SESSION.fresh, now);
    expect(s).toHaveLength(SESSION.max);
    expect(s.map((c) => c.id)).toContain('c99');
    expect(s.map((c) => c.id)).not.toContain('c0');
  });
  it('counts unseen cards as new, not due', () => {
    const r = sortCards(cards, new Map(), now);
    expect([r.review.length, r.fresh.length]).toEqual([0, 100]);
  });
});
