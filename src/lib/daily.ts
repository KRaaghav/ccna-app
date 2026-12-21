// Daily challenges: four small goals that reset every day. Which topic and
// which subnet difficulty you get is picked from the date, so it's the same all
// day and different tomorrow.

import type { IconName } from '../components/ui/Icon';
import { StudyTopic, TOPICS_MAP } from '../data/blueprint';
import { dateSeed } from './quizBuilder';
import { seeded } from './random';
import { Difficulty } from './subnet';

export type DailyId = 'quiz' | 'subnet' | 'cards' | 'topic';

export const DAILY_TARGETS = { subnet: 5, cards: 15 } as const;
export const SWEEP_BONUS_XP = 50;

export interface DailyCounts {
  quizDone: boolean;
  subnetsSolved: number;
  cardsReviewed: number;
  topicChecked: boolean;
}

export interface DailyChallenge {
  id: DailyId;
  title: string;
  body: string;
  icon: IconName;
  progress: number;
  target: number;
  done: boolean;
}

export function topicOfTheDay(day: string): StudyTopic {
  const rng = seeded(dateSeed(`topic:${day}`));
  return TOPICS_MAP[Math.floor(rng() * TOPICS_MAP.length)];
}

/** Mon/Tue easy, Wed/Thu medium, Fri-Sun hard. */
export function subnetDifficultyForDay(day: string): Difficulty {
  const [y, m, d] = day.split('-').map(Number);
  const weekday = new Date(y, m - 1, d).getDay(); // 0 = Sunday
  if (weekday === 1 || weekday === 2) return 'easy';
  if (weekday === 3 || weekday === 4) return 'medium';
  return 'hard';
}

export function dailyChallenges(day: string, c: DailyCounts): DailyChallenge[] {
  const topic = topicOfTheDay(day);
  const diff = subnetDifficultyForDay(day);
  return [
    { id: 'quiz', title: 'Daily quiz', body: '5 questions + 1 subnet problem', icon: 'bolt', progress: c.quizDone ? 1 : 0, target: 1, done: c.quizDone },
    {
      id: 'subnet',
      title: 'Subnet sprint',
      body: `Solve ${DAILY_TARGETS.subnet} ${diff} subnet problems`,
      icon: 'calculator',
      progress: Math.min(c.subnetsSolved, DAILY_TARGETS.subnet),
      target: DAILY_TARGETS.subnet,
      done: c.subnetsSolved >= DAILY_TARGETS.subnet,
    },
    {
      id: 'cards',
      title: 'Card sweep',
      body: `Review ${DAILY_TARGETS.cards} flashcards`,
      icon: 'cards',
      progress: Math.min(c.cardsReviewed, DAILY_TARGETS.cards),
      target: DAILY_TARGETS.cards,
      done: c.cardsReviewed >= DAILY_TARGETS.cards,
    },
    { id: 'topic', title: 'Topic of the day', body: `Quick check: ${topic.title}`, icon: 'book', progress: c.topicChecked ? 1 : 0, target: 1, done: c.topicChecked },
  ];
}
