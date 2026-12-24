// SM-2 spaced repetition (the algorithm behind Anki/SuperMemo), simplified to
// the two buttons the flashcard screen shows.

import { Rng, shuffle } from './random';
import { CardState } from './types';

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Quality 0-5 from SM-2. The swipe UI uses KNOW = 4 and AGAIN = 1. */
export const QUALITY = { AGAIN: 1, KNOW: 4 } as const;

export function newCardState(cardId: string, now = Date.now()): CardState {
  return { cardId, ease: 2.5, interval: 0, reps: 0, due: now };
}

/**
 * Returns the card's next state after a review.
 * - Fail (quality < 3): start over; show again in 1 minute (later in the same session).
 * - Pass: 1 day, then 6 days, then interval × ease.
 * Ease drifts up for easy answers, down for hard ones, but never below 1.3.
 */
export function review(state: CardState, quality: number, now = Date.now()): CardState {
  const q = Math.max(0, Math.min(5, quality));
  const ease = Math.max(1.3, state.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  if (q < 3) {
    return { ...state, ease, reps: 0, interval: 0, due: now + 60 * 1000 };
  }
  const reps = state.reps + 1;
  const interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(state.interval * ease);
  return { ...state, ease, reps, interval, due: now + interval * DAY_MS };
}

export function isDue(state: CardState | undefined, now = Date.now()): boolean {
  return !state || state.due <= now;
}

type States = Map<string, CardState>;

/** Most cards in one sitting, and how many of them can be ones you've never seen. */
export const SESSION = { max: 30, fresh: 10, freshInDeck: 20 };

/** Splits cards into reviews that are due (most overdue first) and ones never seen. */
export function sortCards<T extends { id: string }>(cards: T[], states: States, now = Date.now()): { review: T[]; fresh: T[] } {
  return {
    review: cards.filter((c) => states.has(c.id) && isDue(states.get(c.id), now)).sort((a, b) => states.get(a.id)!.due - states.get(b.id)!.due),
    fresh: cards.filter((c) => !states.has(c.id)),
  };
}

/** Due reviews always come first; new cards only fill what's left, a few at a time. */
export function pickSession<T extends { id: string }>(cards: T[], states: States, freshLimit = SESSION.fresh, now = Date.now(), rng: Rng = Math.random): T[] {
  const { review: due, fresh } = sortCards(cards, states, now);
  const reviews = due.slice(0, SESSION.max);
  return [...shuffle(reviews, rng), ...shuffle(fresh, rng).slice(0, Math.min(freshLimit, SESSION.max - reviews.length))];
}

/** A card counts as "learned" once it has survived a few reviews in a row. */
export function isLearned(state: CardState | undefined): boolean {
  return !!state && state.reps >= 2;
}

/** Short label for when a card would come back, e.g. "1m", "6d", "3w", "2mo". */
export function intervalLabel(next: CardState, now = Date.now()): string {
  const ms = Math.max(0, next.due - now);
  const min = Math.round(ms / 60000);
  if (min < 60) return `${Math.max(1, min)}m`;
  const days = Math.round(ms / DAY_MS);
  if (days < 1) return `${Math.round(min / 60)}h`;
  if (days < 14) return `${days}d`;
  if (days < 60) return `${Math.round(days / 7)}w`;
  return `${Math.round(days / 30)}mo`;
}
