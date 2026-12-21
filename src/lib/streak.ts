// Streaks and streak freezes. Days are local calendar dates as "YYYY-MM-DD".

export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  // Noon avoids daylight-saving edge cases shifting the date.
  return dayKey(new Date(y, m - 1, d + n, 12));
}

export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

/**
 * Current streak: consecutive days (active or frozen) ending today. If today
 * has no activity yet, the streak is still alive if yesterday counts.
 */
export function currentStreak(covered: Set<string>, today: string): number {
  let day = covered.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (covered.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function longestStreak(covered: Set<string>): number {
  const days = [...covered].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of days) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/**
 * Which missed days should be filled with freezes when the app opens.
 * Only fills a gap that sits between the last covered day and today, and only
 * if there are enough freezes for the whole gap (otherwise the streak is lost).
 */
export function freezesToApply(covered: Set<string>, today: string, freezes: number): string[] {
  const days = [...covered].filter((d) => d < today).sort();
  const last = days[days.length - 1];
  if (!last) return [];
  const gap = daysBetween(last, today) - 1; // missed days between last activity and today
  if (gap <= 0 || gap > freezes) return [];
  return Array.from({ length: gap }, (_, i) => addDays(last, i + 1));
}

/** Earn a freeze every 7 streak days, hold at most 2. */
export const MAX_FREEZES = 2;
export function earnsFreeze(streak: number): boolean {
  return streak > 0 && streak % 7 === 0;
}
