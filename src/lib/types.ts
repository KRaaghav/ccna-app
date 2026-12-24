// Shared data models used across the app.

export type Topic = 1 | 2 | 3 | 4 | 5 | 6;

export const TOPICS: Record<Topic, { name: string; short: string; weight: number }> = {
  1: { name: 'Network Fundamentals', short: 'Fundamentals', weight: 0.2 },
  2: { name: 'Network Access', short: 'Access', weight: 0.2 },
  3: { name: 'IP Connectivity', short: 'Connectivity', weight: 0.25 },
  4: { name: 'IP Services', short: 'Services', weight: 0.1 },
  5: { name: 'Security Fundamentals', short: 'Security', weight: 0.15 },
  6: { name: 'Automation and Programmability', short: 'Automation', weight: 0.1 },
};

export const TOPIC_IDS: Topic[] = [1, 2, 3, 4, 5, 6];

export type QuestionType = 'single' | 'multi' | 'order' | 'match' | 'fill';

/**
 * The shape of `answer` depends on `type`:
 * - single: number            index of the correct option
 * - multi:  number[]          indexes of every correct option
 * - order:  number[]          option indexes in the correct order
 * - match:  number[]          answer[i] = index in `matchTargets` that pairs with options[i]
 * - fill:   string[]          every accepted answer (compared case/space-insensitively)
 */
export type Answer = number | number[] | string[];

export interface Question {
  id: string;
  topic: Topic;
  subtopic: string;
  type: QuestionType;
  question: string;
  /** Optional CLI output or config shown above the question (monospace). */
  exhibit?: string;
  options: string[];
  /** Only for "match": the right-hand column. */
  matchTargets?: string[];
  answer: Answer;
  explanation: string;
  difficulty: 1 | 2 | 3;
  source: 'original' | 'ai';
}

/** What the user submitted. Same shapes as Answer (fill = [typedText]). */
export type UserResponse = number | number[] | string[];

export type QuizMode =
  | 'topic'
  | 'mixed'
  | 'exam'
  | 'section'
  | 'quick'
  | 'mistakes'
  | 'bookmarks'
  | 'weak'
  | 'smart'
  | 'daily'
  | 'placement';

export interface QuizConfig {
  mode: QuizMode;
  topic?: Topic;
  count: number;
  /** Seconds; undefined = untimed. */
  timeLimit?: number;
}

export interface AttemptRecord {
  questionId: string;
  topic: Topic;
  correct: boolean;
  response: UserResponse;
  timeMs: number;
}

export interface TopicScore {
  topic: Topic;
  correct: number;
  total: number;
}

export interface SessionResult {
  id: number;
  mode: QuizMode;
  correct: number;
  total: number;
  durationMs: number;
  topicScores: TopicScore[];
  missedIds: string[];
  createdAt: number;
  /** Section number or topic id the quiz was for (section exams, quick checks). */
  ref: string | null;
  /** Every question in order with what was picked (null = not answered). Missing on old results. */
  review: { id: string; response: UserResponse | null }[] | null;
}

export type FlashDeck =
  | 'ports'
  | 'osi'
  | 'commands'
  | 'acronyms'
  | 'ad'
  | 'terms'
  | 'subnetting'
  | 'ipv6'
  | 'switching'
  | 'routing'
  | 'services'
  | 'security'
  | 'wireless'
  | 'automation'
  | 'config';

export interface Flashcard {
  id: string;
  deck: FlashDeck;
  front: string;
  back: string;
}

/** SM-2 scheduling state for a single card. */
export interface CardState {
  cardId: string;
  ease: number;
  interval: number; // days
  reps: number;
  due: number; // epoch ms
}
