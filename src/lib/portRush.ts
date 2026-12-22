// Port Rush: plug each service into the right port before the clock runs out.

import { PortInfo, PORTS } from '../data/reference';
import { pick, Rng, shuffle } from './random';

export const RUSH_SECONDS = 60;
/** Seconds lost for a wrong port. */
export const RUSH_PENALTY = 3;
export const RUSH_MAX_XP = 30;

/** Real TCP/UDP ports only; IP protocol numbers are a different thing. */
export const RUSH_PORTS = PORTS.filter((p) => p.transport !== 'IP');

export interface RushRound {
  service: PortInfo;
  /** Four port labels, one of them right. */
  options: string[];
}

export function nextRound(previous: string | null, missed: string[] = [], rng: Rng = Math.random): RushRound {
  // Every so often bring back something you got wrong this game.
  const retry = missed.filter((n) => n !== previous);
  const pool = retry.length && rng() < 0.35 ? RUSH_PORTS.filter((p) => retry.includes(p.name)) : RUSH_PORTS.filter((p) => p.name !== previous);
  const service = pick(pool, rng);
  const wrong = shuffle(RUSH_PORTS.filter((p) => p.port !== service.port), rng).slice(0, 3);
  return { service, options: shuffle([service.port, ...wrong.map((p) => p.port)], rng) };
}

/** 1x, then 2x from 4 in a row, 3x from 8, 4x from 12. */
export const multiplier = (combo: number) => Math.min(4, 1 + Math.floor(combo / 4));

/** Points for a right answer that makes the combo this long. */
export const rushPoints = (combo: number) => 10 * multiplier(combo);

export const rushXp = (right: number) => Math.min(RUSH_MAX_XP, right);
