// The weekly pass: a ticket with six punches that resets every Monday.

import type { IconName } from '../components/ui/Icon';
import { addDays, daysBetween } from './streak';

export const PASS_BONUS_XP = 150;

export interface WeeklyCounts {
  days: number;
  questions: number;
  cards: number;
  subnets: number;
  stops: number;
  minutes: number;
}

export interface Punch {
  id: keyof WeeklyCounts;
  title: string;
  icon: IconName;
  progress: number;
  target: number;
  done: boolean;
}

const GOALS: { id: keyof WeeklyCounts; title: string; icon: IconName; target: number }[] = [
  { id: 'days', title: 'Study days', icon: 'fire', target: 5 },
  { id: 'questions', title: 'Questions', icon: 'bolt', target: 75 },
  { id: 'cards', title: 'Flashcards', icon: 'cards', target: 40 },
  { id: 'subnets', title: 'Subnets', icon: 'calculator', target: 15 },
  { id: 'stops', title: 'Stops passed', icon: 'map', target: 3 },
  { id: 'minutes', title: 'Focus minutes', icon: 'clock', target: 50 },
];

/** The Monday of the week a day falls in. */
export function weekStart(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const weekday = new Date(y, m - 1, d, 12).getDay(); // 0 = Sunday
  return addDays(day, -((weekday + 6) % 7));
}

/** Days left including today: 7 on Monday, 1 on Sunday. */
export const daysLeftInWeek = (day: string) => 7 - daysBetween(weekStart(day), day);

export function weeklyPunches(c: WeeklyCounts): Punch[] {
  return GOALS.map((g) => ({ ...g, progress: Math.min(c[g.id], g.target), done: c[g.id] >= g.target }));
}
