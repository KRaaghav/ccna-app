// Unfinished labs. Only the commands are saved: every lab starts from the same
// setup, so typing them again rebuilds the devices exactly as they were left.

import { benchById } from '../data/tickets';
import { IosSession } from './ios/cli';
import type { TermLine } from './termBlocks';

export interface Bench {
  sessions: Record<string, IosSession>;
  lines: Record<string, TermLine[]>;
  active: string;
  stepFrom: Record<string, number>;
  hintsShown: number;
}

/** How much old output to bring back for each device. */
const KEEP_LINES = 200;

/** A lab's devices as they are at the start. */
export function bootLab(labId: string): Record<string, IosSession> {
  const out: Record<string, IosSession> = {};
  for (const dev of benchById(labId)?.devices ?? []) {
    const s = new IosSession({ kind: dev.kind, hostname: dev.name, connected: dev.connected });
    for (const cmd of dev.setup ?? []) s.execute(cmd);
    s.history = [];
    s.accepted = [];
    s.mode = 'user';
    out[dev.name] = s;
  }
  return out;
}

export function packBench(b: Bench): string {
  return JSON.stringify({
    typed: Object.fromEntries(Object.entries(b.sessions).map(([k, s]) => [k, s.history])),
    lines: Object.fromEntries(Object.entries(b.lines).map(([k, l]) => [k, l.slice(-KEEP_LINES)])),
    active: b.active,
    stepFrom: b.stepFrom,
    hintsShown: b.hintsShown,
  });
}

/** Null when nothing usable is saved, so the lab simply starts fresh. */
export function unpackBench(labId: string, json: string | null): Bench | null {
  if (!json) return null;
  try {
    const { typed, lines, active, stepFrom, hintsShown } = JSON.parse(json);
    const sessions = bootLab(labId);
    if (!sessions[active]) return null;
    for (const [name, s] of Object.entries(sessions)) for (const cmd of typed[name] ?? []) s.execute(cmd);
    return { sessions, lines: lines ?? {}, active, stepFrom: stepFrom ?? {}, hintsShown: hintsShown ?? 0 };
  } catch {
    return null;
  }
}
