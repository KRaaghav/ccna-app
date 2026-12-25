// All SQLite access lives here so screens never write SQL directly.

import type { SQLiteDatabase } from 'expo-sqlite';
import { LABS } from '../data/labs';
import { BUNDLED_QUESTIONS } from '../data/questions';
import { countsForReadiness } from './mockExam';
import { TICKETS } from '../data/tickets';
import { BadgeStats, earnedBadgeIds } from './badges';
import { DailyChallenge, dailyChallenges, subnetDifficultyForDay, SWEEP_BONUS_XP, topicOfTheDay } from './daily';
import { QuestionStat, dateSeed } from './quizBuilder';
import { GearId, LockerStats, unlockedIds } from './locker';
import { parsePaused, PausedQuiz, PausedSlot, slotFor } from './paused';
import { PastAnswer } from './review';
import { RIDE_XP } from './ride';
import { levelInfo, topicMastery } from './scoring';
import { currentStreak, dayKey, earnsFreeze, freezesToApply, longestStreak, MAX_FREEZES } from './streak';
import { PASS_BONUS_XP, Punch, weeklyPunches, weekStart } from './weekly';
import { AttemptRecord, CardState, Question, QuizMode, SessionResult, Topic, TOPIC_IDS, TopicScore } from './types';

const SCHEMA_VERSION = 5;

/** Runs once when the database opens (via SQLiteProvider onInit). */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS questions (
        id TEXT PRIMARY KEY NOT NULL,
        topic INTEGER NOT NULL,
        subtopic TEXT NOT NULL,
        type TEXT NOT NULL,
        question TEXT NOT NULL,
        options TEXT NOT NULL,
        match_targets TEXT,
        answer TEXT NOT NULL,
        explanation TEXT NOT NULL,
        difficulty INTEGER NOT NULL,
        source TEXT NOT NULL DEFAULT 'original',
        reported INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        mode TEXT NOT NULL,
        correct INTEGER NOT NULL,
        total INTEGER NOT NULL,
        duration_ms INTEGER NOT NULL,
        topic_scores TEXT NOT NULL,
        missed_ids TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question_id TEXT NOT NULL,
        topic INTEGER NOT NULL,
        correct INTEGER NOT NULL,
        time_ms INTEGER NOT NULL,
        session_id INTEGER,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_attempts_topic ON attempts(topic, created_at);
      CREATE INDEX IF NOT EXISTS idx_attempts_q ON attempts(question_id);
      CREATE TABLE IF NOT EXISTS bookmarks (
        question_id TEXT PRIMARY KEY NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS card_state (
        card_id TEXT PRIMARY KEY NOT NULL,
        ease REAL NOT NULL,
        interval INTEGER NOT NULL,
        reps INTEGER NOT NULL,
        due INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS subnet_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kind TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        correct INTEGER NOT NULL,
        time_ms INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS daily_log (
        day TEXT PRIMARY KEY NOT NULL,
        xp INTEGER NOT NULL DEFAULT 0,
        questions INTEGER NOT NULL DEFAULT 0,
        study_minutes INTEGER NOT NULL DEFAULT 0,
        daily_done INTEGER NOT NULL DEFAULT 0,
        frozen INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS labs_done (
        lab_id TEXT PRIMARY KEY NOT NULL,
        completed_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
  }
  if (version < 2) {
    // v2: remember which section/topic a session was for.
    await db.execAsync('ALTER TABLE sessions ADD COLUMN ref TEXT');
  }
  if (version < 3) {
    // v3: daily challenge counters.
    await db.execAsync(
      'ALTER TABLE daily_log ADD COLUMN cards_reviewed INTEGER NOT NULL DEFAULT 0; ALTER TABLE daily_log ADD COLUMN sweep INTEGER NOT NULL DEFAULT 0;',
    );
  }
  if (version < 4) {
    // v4: exhibits (CLI output shown with a question).
    await db.execAsync('ALTER TABLE questions ADD COLUMN exhibit TEXT');
  }
  if (version < 5) {
    // v5: what was picked for each question, so finished quizzes can be reviewed.
    await db.execAsync('ALTER TABLE sessions ADD COLUMN review TEXT');
  }
  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  // Refresh the bundled questions only when they've changed, so the app opens fast.
  const bank = String(dateSeed(JSON.stringify(BUNDLED_QUESTIONS)));
  if ((await getMeta(db, 'bank')) !== bank) {
    await upsertQuestions(db, BUNDLED_QUESTIONS);
    await setMeta(db, 'bank', bank);
  }
}

// ---------- Questions ----------

type QuestionRow = {
  id: string;
  topic: number;
  subtopic: string;
  type: string;
  question: string;
  exhibit: string | null;
  options: string;
  match_targets: string | null;
  answer: string;
  explanation: string;
  difficulty: number;
  source: string;
};

function rowToQuestion(r: QuestionRow): Question {
  return {
    id: r.id,
    topic: r.topic as Topic,
    subtopic: r.subtopic,
    type: r.type as Question['type'],
    question: r.question,
    exhibit: r.exhibit ?? undefined,
    options: JSON.parse(r.options),
    matchTargets: r.match_targets ? JSON.parse(r.match_targets) : undefined,
    answer: JSON.parse(r.answer),
    explanation: r.explanation,
    difficulty: r.difficulty as Question['difficulty'],
    source: r.source as Question['source'],
  };
}

/** Insert new questions or update existing ones with the same id. */
export async function upsertQuestions(db: SQLiteDatabase, questions: Question[]): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const q of questions) {
      await db.runAsync(
        `INSERT INTO questions (id, topic, subtopic, type, question, options, match_targets, answer, explanation, difficulty, source, exhibit)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET topic=excluded.topic, subtopic=excluded.subtopic, type=excluded.type,
           question=excluded.question, exhibit=excluded.exhibit, options=excluded.options, match_targets=excluded.match_targets,
           answer=excluded.answer, explanation=excluded.explanation, difficulty=excluded.difficulty, source=excluded.source`,
        q.id,
        q.topic,
        q.subtopic,
        q.type,
        q.question,
        JSON.stringify(q.options),
        q.matchTargets ? JSON.stringify(q.matchTargets) : null,
        JSON.stringify(q.answer),
        q.explanation,
        q.difficulty,
        q.source,
        q.exhibit ?? null,
      );
    }
  });
}

export async function getQuestions(
  db: SQLiteDatabase,
  opts: { topic?: Topic; subtopic?: string; ids?: string[] } = {},
): Promise<Question[]> {
  let sql = 'SELECT * FROM questions WHERE reported = 0';
  const params: (string | number)[] = [];
  if (opts.topic) {
    sql += ' AND topic = ?';
    params.push(opts.topic);
  }
  if (opts.subtopic) {
    sql += ' AND subtopic = ?';
    params.push(opts.subtopic);
  }
  if (opts.ids) {
    if (opts.ids.length === 0) return [];
    sql += ` AND id IN (${opts.ids.map(() => '?').join(',')})`;
    params.push(...opts.ids);
  }
  const rows = await db.getAllAsync<QuestionRow>(sql, params);
  const list = rows.map(rowToQuestion);
  // Keep the caller's order when specific ids were asked for.
  if (opts.ids) {
    const order = new Map(opts.ids.map((id, i) => [id, i]));
    list.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  }
  return list;
}

export async function questionCounts(db: SQLiteDatabase): Promise<Record<Topic, number>> {
  const rows = await db.getAllAsync<{ topic: number; n: number }>(
    'SELECT topic, COUNT(*) AS n FROM questions WHERE reported = 0 GROUP BY topic',
  );
  const out = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 } as Record<Topic, number>;
  rows.forEach((r) => (out[r.topic as Topic] = r.n));
  return out;
}

/** Hides a question (used for "report a wrong AI question"). */
export async function reportQuestion(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('UPDATE questions SET reported = 1 WHERE id = ?', id);
}

// ---------- Bookmarks ----------

export async function getBookmarkIds(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ question_id: string }>('SELECT question_id FROM bookmarks ORDER BY created_at DESC');
  return rows.map((r) => r.question_id);
}

export async function toggleBookmark(db: SQLiteDatabase, id: string): Promise<boolean> {
  const existing = await db.getFirstAsync('SELECT 1 FROM bookmarks WHERE question_id = ?', id);
  if (existing) {
    await db.runAsync('DELETE FROM bookmarks WHERE question_id = ?', id);
    return false;
  }
  await db.runAsync('INSERT INTO bookmarks (question_id, created_at) VALUES (?, ?)', id, Date.now());
  return true;
}

// ---------- Attempts and sessions ----------

/** Questions whose most recent attempt was wrong — the "Review mistakes" pool. */
export async function getMistakeIds(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ question_id: string }>(
    `SELECT a.question_id FROM attempts a
     JOIN (SELECT question_id, MAX(id) AS last FROM attempts GROUP BY question_id) l ON a.id = l.last
     WHERE a.correct = 0`,
  );
  return rows.map((r) => r.question_id);
}

export async function getQuestionStats(db: SQLiteDatabase): Promise<QuestionStat[]> {
  return db.getAllAsync<QuestionStat>(
    `SELECT question_id AS questionId, SUM(correct = 0) AS wrong, SUM(correct = 1) AS right
     FROM attempts GROUP BY question_id`,
  );
}

/** Every answer ever given, oldest first, with the study topic it belongs to. */
export async function getAnswerHistory(db: SQLiteDatabase): Promise<(PastAnswer & { topic: number; subtopic: string })[]> {
  const rows = await db.getAllAsync<{ questionId: string; correct: number; at: number; topic: number; subtopic: string }>(
    `SELECT a.question_id AS questionId, a.correct, a.created_at AS at, q.topic, q.subtopic
     FROM attempts a JOIN questions q ON q.id = a.question_id WHERE q.reported = 0 ORDER BY a.id`,
  );
  return rows.map((r) => ({ ...r, correct: r.correct === 1 }));
}

/** Records one answered question and its XP immediately (so quitting mid-quiz still counts). */
export async function recordAttempt(db: SQLiteDatabase, a: AttemptRecord, xp: number): Promise<void> {
  await db.runAsync(
    'INSERT INTO attempts (question_id, topic, correct, time_ms, created_at) VALUES (?, ?, ?, ?, ?)',
    a.questionId,
    a.topic,
    a.correct ? 1 : 0,
    Math.round(a.timeMs),
    Date.now(),
  );
  await logActivity(db, { xp, questions: 1 });
}

export async function saveSession(
  db: SQLiteDatabase,
  s: {
    mode: QuizMode;
    correct: number;
    total: number;
    durationMs: number;
    topicScores: TopicScore[];
    missedIds: string[];
    ref?: string | null;
    review?: SessionResult['review'];
  },
): Promise<number> {
  const res = await db.runAsync(
    'INSERT INTO sessions (mode, correct, total, duration_ms, topic_scores, missed_ids, created_at, ref, review) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    s.mode,
    s.correct,
    s.total,
    Math.round(s.durationMs),
    JSON.stringify(s.topicScores),
    JSON.stringify(s.missedIds),
    Date.now(),
    s.ref ?? null,
    s.review ? JSON.stringify(s.review) : null,
  );
  return res.lastInsertRowId;
}

type SessionRow = {
  id: number;
  mode: string;
  correct: number;
  total: number;
  duration_ms: number;
  topic_scores: string;
  missed_ids: string;
  created_at: number;
  ref: string | null;
  review: string | null;
};

const rowToSession = (r: SessionRow): SessionResult => ({
  id: r.id,
  mode: r.mode as QuizMode,
  correct: r.correct,
  total: r.total,
  durationMs: r.duration_ms,
  topicScores: JSON.parse(r.topic_scores),
  missedIds: JSON.parse(r.missed_ids),
  createdAt: r.created_at,
  ref: r.ref ?? null,
  review: r.review ? JSON.parse(r.review) : null,
});

export async function getSession(db: SQLiteDatabase, id: number): Promise<SessionResult | null> {
  const r = await db.getFirstAsync<SessionRow>('SELECT * FROM sessions WHERE id = ?', id);
  return r ? rowToSession(r) : null;
}

export async function getSessions(db: SQLiteDatabase, mode?: QuizMode, limit = 50): Promise<SessionResult[]> {
  const rows = mode
    ? await db.getAllAsync<SessionRow>('SELECT * FROM sessions WHERE mode = ? ORDER BY id DESC LIMIT ?', mode, limit)
    : await db.getAllAsync<SessionRow>('SELECT * FROM sessions ORDER BY id DESC LIMIT ?', limit);
  return rows.map(rowToSession);
}

// ---------- Paused quizzes ----------

export async function getPaused(db: SQLiteDatabase, slot: PausedSlot): Promise<PausedQuiz | null> {
  const p = parsePaused(await getMeta(db, `paused:${slot}`));
  // Yesterday's daily challenge can't be finished today.
  return p?.params.mode === 'daily' && dayKey(new Date(p.savedAt)) !== dayKey() ? null : p;
}

export const savePaused = (db: SQLiteDatabase, p: PausedQuiz): Promise<void> => setMeta(db, `paused:${slotFor(p.params.mode)}`, JSON.stringify(p));

export async function clearPaused(db: SQLiteDatabase, slot: PausedSlot): Promise<void> {
  await db.runAsync('DELETE FROM meta WHERE key = ?', `paused:${slot}`);
}

/** Every paused quiz, most recent first. */
export async function getAllPaused(db: SQLiteDatabase): Promise<PausedQuiz[]> {
  const list = await Promise.all((['exam', 'section', 'quiz'] as const).map((s) => getPaused(db, s)));
  return list.filter((p) => p !== null).sort((a, b) => b.savedAt - a.savedAt);
}

/** Mastery per topic from the latest 20 attempts in each. */
export async function getMastery(db: SQLiteDatabase): Promise<Record<Topic, number>> {
  const out = {} as Record<Topic, number>;
  for (const t of TOPIC_IDS) {
    const rows = await db.getAllAsync<{ correct: number }>(
      'SELECT correct FROM attempts WHERE topic = ? ORDER BY id DESC LIMIT 20',
      t,
    );
    out[t] = topicMastery(rows.map((r) => r.correct === 1));
  }
  return out;
}

export async function getTopicAccuracy(db: SQLiteDatabase): Promise<TopicScore[]> {
  const rows = await db.getAllAsync<{ topic: number; correct: number; total: number }>(
    'SELECT topic, SUM(correct) AS correct, COUNT(*) AS total FROM attempts GROUP BY topic',
  );
  return rows.map((r) => ({ topic: r.topic as Topic, correct: r.correct, total: r.total }));
}

/** Accuracy per day for the last `days` days that had any answers. */
export async function getAccuracyByDay(db: SQLiteDatabase, days = 30): Promise<{ day: string; pct: number; n: number }[]> {
  const since = Date.now() - days * 86400000;
  const rows = await db.getAllAsync<{ created_at: number; correct: number }>(
    'SELECT created_at, correct FROM attempts WHERE created_at >= ? ORDER BY created_at',
    since,
  );
  const map = new Map<string, { c: number; n: number }>();
  for (const r of rows) {
    const k = dayKey(new Date(r.created_at));
    const v = map.get(k) ?? { c: 0, n: 0 };
    v.c += r.correct;
    v.n += 1;
    map.set(k, v);
  }
  return [...map.entries()].map(([day, v]) => ({ day, pct: Math.round((v.c / v.n) * 100), n: v.n }));
}

/** Best score (0-1) per ref for a mode, e.g. each topic's quick check or each section exam. */
export async function getBestByRef(db: SQLiteDatabase, mode: QuizMode): Promise<Record<string, number>> {
  const rows = await db.getAllAsync<{ ref: string; best: number }>(
    'SELECT ref, MAX(CAST(correct AS REAL) / total) AS best FROM sessions WHERE mode = ? AND ref IS NOT NULL AND total > 0 GROUP BY ref',
    mode,
  );
  return Object.fromEntries(rows.map((r) => [r.ref, r.best]));
}

// ---------- Flashcards ----------

export async function getCardStates(db: SQLiteDatabase): Promise<Map<string, CardState>> {
  const rows = await db.getAllAsync<{ card_id: string; ease: number; interval: number; reps: number; due: number }>(
    'SELECT * FROM card_state',
  );
  return new Map(rows.map((r) => [r.card_id, { cardId: r.card_id, ease: r.ease, interval: r.interval, reps: r.reps, due: r.due }]));
}

export async function saveCardState(db: SQLiteDatabase, s: CardState, xp: number): Promise<void> {
  await db.runAsync(
    `INSERT INTO card_state (card_id, ease, interval, reps, due) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(card_id) DO UPDATE SET ease=excluded.ease, interval=excluded.interval, reps=excluded.reps, due=excluded.due`,
    s.cardId,
    s.ease,
    s.interval,
    s.reps,
    s.due,
  );
  await logActivity(db, { xp, cardsReviewed: 1 });
}

/** Takes back the last grade: the card returns to how it was before. */
export async function undoCardReview(db: SQLiteDatabase, cardId: string, before: CardState | undefined, xp: number): Promise<void> {
  if (before) {
    await db.runAsync('UPDATE card_state SET ease = ?, interval = ?, reps = ?, due = ? WHERE card_id = ?', before.ease, before.interval, before.reps, before.due, cardId);
  } else {
    await db.runAsync('DELETE FROM card_state WHERE card_id = ?', cardId);
  }
  await db.runAsync('UPDATE daily_log SET xp = MAX(0, xp - ?), cards_reviewed = MAX(0, cards_reviewed - 1) WHERE day = ?', xp, dayKey());
}

// ---------- Subnet trainer ----------

export async function recordSubnetRun(
  db: SQLiteDatabase,
  r: { kind: string; difficulty: string; correct: boolean; timeMs: number },
  xp: number,
): Promise<void> {
  await db.runAsync(
    'INSERT INTO subnet_runs (kind, difficulty, correct, time_ms, created_at) VALUES (?, ?, ?, ?, ?)',
    r.kind,
    r.difficulty,
    r.correct ? 1 : 0,
    Math.round(r.timeMs),
    Date.now(),
  );
  await logActivity(db, { xp });
}

export async function getBestTimes(db: SQLiteDatabase): Promise<Record<string, number>> {
  const rows = await db.getAllAsync<{ key: string; best: number }>(
    "SELECT kind || ':' || difficulty AS key, MIN(time_ms) AS best FROM subnet_runs WHERE correct = 1 GROUP BY kind, difficulty",
  );
  return Object.fromEntries(rows.map((r) => [r.key, r.best]));
}

export async function getSubnetStats(db: SQLiteDatabase): Promise<{ solved: number; total: number }> {
  const r = await db.getFirstAsync<{ solved: number | null; total: number }>(
    'SELECT SUM(correct) AS solved, COUNT(*) AS total FROM subnet_runs',
  );
  return { solved: r?.solved ?? 0, total: r?.total ?? 0 };
}

// ---------- Daily activity, XP, streaks ----------

export async function logActivity(
  db: SQLiteDatabase,
  a: { xp?: number; questions?: number; studyMinutes?: number; dailyDone?: boolean; cardsReviewed?: number },
): Promise<void> {
  await db.runAsync(
    `INSERT INTO daily_log (day, xp, questions, study_minutes, daily_done, cards_reviewed) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(day) DO UPDATE SET xp = xp + excluded.xp, questions = questions + excluded.questions,
       study_minutes = study_minutes + excluded.study_minutes, daily_done = MAX(daily_done, excluded.daily_done),
       cards_reviewed = cards_reviewed + excluded.cards_reviewed`,
    dayKey(),
    a.xp ?? 0,
    a.questions ?? 0,
    a.studyMinutes ?? 0,
    a.dailyDone ? 1 : 0,
    a.cardsReviewed ?? 0,
  );
}

export interface DayRow {
  day: string;
  xp: number;
  questions: number;
  study_minutes: number;
  daily_done: number;
  frozen: number;
  cards_reviewed: number;
  sweep: number;
}

export async function getDailyLog(db: SQLiteDatabase): Promise<DayRow[]> {
  return db.getAllAsync<DayRow>('SELECT * FROM daily_log ORDER BY day');
}

export async function getMeta(db: SQLiteDatabase, key: string): Promise<string | null> {
  const r = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', key);
  return r?.value ?? null;
}

export async function setMeta(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

/** A day counts toward the streak if you earned XP or a freeze covered it. */
const isCovered = (d: DayRow) => d.xp > 0 || d.frozen === 1;

/**
 * Called when the app opens: spends streak freezes on missed days if possible,
 * and awards a new freeze each time the streak hits a multiple of 7.
 */
export async function maintainStreak(db: SQLiteDatabase): Promise<void> {
  const today = dayKey();
  const log = await getDailyLog(db);
  const covered = new Set(log.filter(isCovered).map((d) => d.day));
  let freezes = Number((await getMeta(db, 'freezes')) ?? '0');
  const fill = freezesToApply(covered, today, freezes);
  for (const day of fill) {
    await db.runAsync(
      'INSERT INTO daily_log (day, frozen) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET frozen = 1',
      day,
    );
    covered.add(day);
  }
  freezes -= fill.length;
  // Award a freeze once per 7-day milestone (remember the last streak we rewarded).
  const streak = currentStreak(covered, today);
  const lastAward = Number((await getMeta(db, 'freezeAwardedAt')) ?? '0');
  if (earnsFreeze(streak) && streak !== lastAward) {
    freezes = Math.min(MAX_FREEZES, freezes + 1);
    await setMeta(db, 'freezeAwardedAt', String(streak));
  }
  await setMeta(db, 'freezes', String(freezes));
}

export interface Summary {
  xp: number;
  streak: number;
  longest: number;
  freezes: number;
  today: DayRow | null;
  questionsAnswered: number;
}

export async function getSummary(db: SQLiteDatabase): Promise<Summary> {
  const log = await getDailyLog(db);
  const today = dayKey();
  const covered = new Set(log.filter(isCovered).map((d) => d.day));
  const totals = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM attempts');
  return {
    xp: log.reduce((s, d) => s + d.xp, 0),
    streak: currentStreak(covered, today),
    longest: longestStreak(covered),
    freezes: Number((await getMeta(db, 'freezes')) ?? '0'),
    today: log.find((d) => d.day === today) ?? null,
    questionsAnswered: totals?.n ?? 0,
  };
}

// ---------- Labs ----------

export async function markLabDone(db: SQLiteDatabase, labId: string): Promise<boolean> {
  const res = await db.runAsync('INSERT OR IGNORE INTO labs_done (lab_id, completed_at) VALUES (?, ?)', labId, Date.now());
  return res.changes > 0; // true the first time only, so XP is awarded once
}

export async function getLabsDone(db: SQLiteDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ lab_id: string }>('SELECT lab_id FROM labs_done');
  return new Set(rows.map((r) => r.lab_id));
}

// Unfinished labs, one row each. See savedLabs.ts for what's inside.
export const getSavedLab = (db: SQLiteDatabase, labId: string): Promise<string | null> => getMeta(db, `lab:${labId}`);

export async function saveLab(db: SQLiteDatabase, labId: string, bench: string): Promise<void> {
  await setMeta(db, `lab:${labId}`, bench);
  await setMeta(db, 'lastLab', labId);
}

export async function clearSavedLab(db: SQLiteDatabase, labId: string): Promise<void> {
  await db.runAsync('DELETE FROM meta WHERE key = ?', `lab:${labId}`);
}

/** Labs and tickets that were started and not finished, and the one used last. */
export async function getOpenLabs(db: SQLiteDatabase): Promise<{ ids: Set<string>; last: string | null }> {
  const rows = await db.getAllAsync<{ key: string }>("SELECT key FROM meta WHERE key LIKE 'lab:%'");
  const ids = new Set(rows.map((r) => r.key.slice(4)));
  const last = await getMeta(db, 'lastLab');
  return { ids, last: last && ids.has(last) ? last : null };
}

// ---------- Rides, Port Rush, weekly pass, Pip's locker ----------

const metaList = async (db: SQLiteDatabase, key: string): Promise<string[]> => JSON.parse((await getMeta(db, key)) ?? '[]');

/** Topics whose lesson has been ridden to the end. */
export const getRides = async (db: SQLiteDatabase): Promise<Set<string>> => new Set(await metaList(db, 'rides'));

/** Records a finished lesson and returns the XP it earned (more the first time). */
export async function finishRide(db: SQLiteDatabase, topicId: string): Promise<number> {
  const rides = await getRides(db);
  const xp = rides.has(topicId) ? RIDE_XP.again : RIDE_XP.first;
  if (!rides.has(topicId)) await setMeta(db, 'rides', JSON.stringify([...rides, topicId]));
  await logActivity(db, { xp });
  return xp;
}

export const getRushBest = async (db: SQLiteDatabase): Promise<number> => Number((await getMeta(db, 'rush_best')) ?? '0');

/** Saves a Port Rush game. Returns true for a new best score. */
export async function saveRush(db: SQLiteDatabase, score: number, xp: number): Promise<boolean> {
  if (xp > 0) await logActivity(db, { xp });
  const best = await getRushBest(db);
  if (score <= best) return false;
  await setMeta(db, 'rush_best', String(score));
  return true;
}

/** This week's punches. Filling the pass pays its bonus once per week. */
export async function getWeeklyPass(db: SQLiteDatabase): Promise<{ punches: Punch[]; full: boolean; filledNow: boolean }> {
  const week = weekStart(dayKey());
  const [y, m, d] = week.split('-').map(Number);
  const since = new Date(y, m - 1, d).getTime();
  const [log, questions, subnets, stops, filled] = await Promise.all([
    db.getFirstAsync<{ days: number; cards: number | null; minutes: number | null }>(
      'SELECT COALESCE(SUM(xp > 0), 0) AS days, SUM(cards_reviewed) AS cards, SUM(study_minutes) AS minutes FROM daily_log WHERE day >= ?',
      week,
    ),
    db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM attempts WHERE created_at >= ?', since),
    db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM subnet_runs WHERE correct = 1 AND created_at >= ?', since),
    db.getFirstAsync<{ n: number }>("SELECT COUNT(DISTINCT ref) AS n FROM sessions WHERE mode = 'quick' AND total > 0 AND correct >= 0.8 * total AND created_at >= ?", since),
    metaList(db, 'passes'),
  ]);
  const punches = weeklyPunches({ days: log?.days ?? 0, cards: log?.cards ?? 0, minutes: log?.minutes ?? 0, questions: questions?.n ?? 0, subnets: subnets?.n ?? 0, stops: stops?.n ?? 0 });
  const full = filled.includes(week);
  if (!full && punches.every((p) => p.done)) {
    await setMeta(db, 'passes', JSON.stringify([...filled, week]));
    await logActivity(db, { xp: PASS_BONUS_XP });
    return { punches, full: true, filledNow: true };
  }
  return { punches, full, filledNow: false };
}

/** Breaks finished in the Quiet car, and the minutes spent there. */
export async function getQuiet(db: SQLiteDatabase): Promise<{ breaks: number; minutes: number }> {
  return { breaks: 0, minutes: 0, ...JSON.parse((await getMeta(db, 'quiet')) ?? '{}') };
}
export async function addQuiet(db: SQLiteDatabase, minutes: number): Promise<void> {
  const q = await getQuiet(db);
  await setMeta(db, 'quiet', JSON.stringify({ breaks: q.breaks + 1, minutes: q.minutes + minutes }));
}

export async function getLockerStats(db: SQLiteDatabase): Promise<LockerStats> {
  const [badge, summary, quick, passes, rushBest, quietStats] = await Promise.all([getBadgeStats(db), getSummary(db), getBestByRef(db, 'quick'), metaList(db, 'passes'), getRushBest(db), getQuiet(db)]);
  return {
    level: levelInfo(summary.xp).level,
    longestStreak: summary.longest,
    labs: badge.labsCompleted,
    subnets: badge.subnetsSolved,
    cards: badge.cardsLearned,
    stops: Object.values(quick).filter((b) => b >= 0.8).length,
    passes: passes.length,
    rushBest,
    bestExam: badge.bestExamPercent,
    tickets: badge.ticketsFixed,
    quiet: quietStats.breaks,
  };
}

/** Gear unlocked since the last check (and remembers it). */
export async function checkNewGear(db: SQLiteDatabase): Promise<GearId[]> {
  const now = unlockedIds(await getLockerStats(db));
  const known = await metaList(db, 'gear');
  const fresh = now.filter((id) => !known.includes(id));
  if (fresh.length) await setMeta(db, 'gear', JSON.stringify([...known, ...fresh]));
  return fresh;
}

// ---------- Backup and reset ----------

const BACKUP_TABLES = ['sessions', 'attempts', 'bookmarks', 'card_state', 'subnet_runs', 'daily_log', 'labs_done', 'meta'] as const;

export async function exportProgress(db: SQLiteDatabase): Promise<object> {
  const data: Record<string, unknown[]> = {};
  for (const t of BACKUP_TABLES) data[t] = await db.getAllAsync(`SELECT * FROM ${t}`);
  // AI-made questions only live on this device, so include them in the backup.
  data.aiQuestions = (await db.getAllAsync<QuestionRow>("SELECT * FROM questions WHERE source = 'ai'")).map(rowToQuestion);
  return { app: 'uplink', version: 1, exportedAt: new Date().toISOString(), data };
}

export async function importProgress(db: SQLiteDatabase, backup: any): Promise<void> {
  if (backup?.app !== 'uplink' || !backup.data) throw new Error('This file is not an Uplink backup.');
  await db.withTransactionAsync(async () => {
    for (const t of BACKUP_TABLES) {
      const rows: Record<string, unknown>[] = backup.data[t] ?? [];
      await db.runAsync(`DELETE FROM ${t}`);
      for (const row of rows) {
        const cols = Object.keys(row);
        if (!cols.every((c) => /^[a-z_]+$/.test(c))) continue; // ignore anything odd
        await db.runAsync(
          `INSERT INTO ${t} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
          cols.map((c) => row[c] as string | number | null),
        );
      }
    }
  });
  // The backup may come from a phone with different questions: check them again next launch.
  await db.runAsync("DELETE FROM meta WHERE key = 'bank'");
  if (Array.isArray(backup.data.aiQuestions)) await upsertQuestions(db, backup.data.aiQuestions);
}

export async function resetProgress(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const t of BACKUP_TABLES) await db.runAsync(`DELETE FROM ${t}`);
    await db.runAsync("DELETE FROM questions WHERE source = 'ai'");
    await db.runAsync('UPDATE questions SET reported = 0');
  });
}

// ---------- Badges ----------

export async function getBadgeStats(db: SQLiteDatabase): Promise<BadgeStats> {
  const summary = await getSummary(db);
  const exams = await getSessions(db, 'exam', 500);
  const benches = await getLabsDone(db);
  const log = await getDailyLog(db);
  const cards = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM card_state WHERE reps >= 2');
  return {
    questionsAnswered: summary.questionsAnswered,
    fullExams: exams.length,
    bestExamPercent: exams.filter((e) => countsForReadiness(e.ref)).reduce((m, e) => Math.max(m, e.total ? (e.correct / e.total) * 100 : 0), 0),
    longestStreak: summary.longest,
    subnetsSolved: (await getSubnetStats(db)).solved,
    cardsLearned: cards?.n ?? 0,
    labsCompleted: LABS.filter((l) => benches.has(l.id)).length,
    ticketsFixed: TICKETS.filter((t) => benches.has(t.id)).length,
    mastery: await getMastery(db),
    dailyChallenges: log.filter((d) => d.daily_done).length,
    studyMinutes: log.reduce((s, d) => s + d.study_minutes, 0),
    dailySweeps: log.filter((d) => d.sweep).length,
  };
}

/** Returns badges earned since the last check (and remembers them). */
export async function checkNewBadges(db: SQLiteDatabase): Promise<string[]> {
  const earned = earnedBadgeIds(await getBadgeStats(db));
  const known = new Set<string>(JSON.parse((await getMeta(db, 'badges')) ?? '[]'));
  const fresh = earned.filter((id) => !known.has(id));
  if (fresh.length) await setMeta(db, 'badges', JSON.stringify(earned));
  return fresh;
}

// ---------- Daily challenges ----------

function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Today's challenge progress. If every challenge is done for the first time
 * today, this also records the "sweep" and awards the bonus XP (once per day).
 */
export async function getDailyStatus(db: SQLiteDatabase): Promise<{ challenges: DailyChallenge[]; sweptNow: boolean; swept: boolean }> {
  const day = dayKey();
  const since = startOfToday();
  const row = await db.getFirstAsync<DayRow>('SELECT * FROM daily_log WHERE day = ?', day);
  const subnets = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM subnet_runs WHERE correct = 1 AND created_at >= ? AND difficulty = ?',
    since,
    subnetDifficultyForDay(day),
  );
  const topic = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM sessions WHERE mode = 'quick' AND ref = ? AND created_at >= ?",
    topicOfTheDay(day).id,
    since,
  );
  const challenges = dailyChallenges(day, {
    quizDone: !!row?.daily_done,
    subnetsSolved: subnets?.n ?? 0,
    cardsReviewed: row?.cards_reviewed ?? 0,
    topicChecked: (topic?.n ?? 0) > 0,
  });
  const all = challenges.every((c) => c.done);
  if (all && !row?.sweep) {
    await logActivity(db, { xp: SWEEP_BONUS_XP });
    await db.runAsync('UPDATE daily_log SET sweep = 1 WHERE day = ?', day);
    return { challenges, sweptNow: true, swept: true };
  }
  return { challenges, sweptNow: false, swept: !!row?.sweep };
}
