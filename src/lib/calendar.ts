// Study calendar: the last few weeks as columns of Monday-to-Sunday days.

import { addDays } from './streak';
import { weekStart } from './weekly';

export interface CalendarDay {
  day: string;
  /** 0 = nothing, 1-4 = more XP. */
  level: 0 | 1 | 2 | 3 | 4;
  frozen: boolean;
  future: boolean;
}

export function xpLevel(xp: number): CalendarDay['level'] {
  if (xp <= 0) return 0;
  return xp < 50 ? 1 : xp < 120 ? 2 : xp < 250 ? 3 : 4;
}

export function calendarWeeks(today: string, log: { day: string; xp: number; frozen: number }[], weeks: number): CalendarDay[][] {
  const byDay = new Map(log.map((d) => [d.day, d]));
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(first, w * 7 + d);
      const row = byDay.get(day);
      return { day, level: xpLevel(row?.xp ?? 0), frozen: !!row?.frozen && !(row.xp > 0), future: day > today };
    }),
  );
}
