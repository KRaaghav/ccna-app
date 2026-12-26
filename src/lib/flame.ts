// How the streak fire grows. It always burns, even on day 0, and every stage is
// visibly bigger and stronger than the one before.

export interface FlameStage {
  name: string;
  /** The streak that reaches this stage. */
  from: number;
  /** Height compared with the full-size flame. */
  scale: number;
  sparks: number;
  /** Size of the two side flames. 0 means none. */
  sides: number;
  /** Strength of the light around it, 0 to 1. */
  glow: number;
  /** Outer, middle and inner color. */
  colors: [string, string, string];
}

export const FLAME_STAGES: FlameStage[] = [
  { name: 'Spark', from: 0, scale: 0.46, sparks: 1, sides: 0, glow: 0.25, colors: ['#FF8A1F', '#FFB52E', '#FFF0A0'] },
  { name: 'Small flame', from: 1, scale: 0.58, sparks: 2, sides: 0, glow: 0.35, colors: ['#FF6A13', '#FFA21F', '#FFE98A'] },
  { name: 'Campfire', from: 3, scale: 0.7, sparks: 4, sides: 0.4, glow: 0.45, colors: ['#F2440A', '#FF9414', '#FFE169'] },
  { name: 'Bonfire', from: 7, scale: 0.8, sparks: 5, sides: 0.52, glow: 0.55, colors: ['#EA2E0C', '#FF8A14', '#FFE05A'] },
  { name: 'Blaze', from: 14, scale: 0.88, sparks: 7, sides: 0.6, glow: 0.7, colors: ['#DE1626', '#FF7412', '#FFDC45'] },
  { name: 'Inferno', from: 30, scale: 0.95, sparks: 9, sides: 0.68, glow: 0.85, colors: ['#C4125C', '#FF5420', '#FFD43A'] },
  { name: 'Blue fire', from: 100, scale: 1, sparks: 11, sides: 0.74, glow: 1, colors: ['#3350FF', '#22B8FF', '#EAFCFF'] },
];

export function flameStage(streak: number): FlameStage {
  return [...FLAME_STAGES].reverse().find((s) => streak >= s.from) ?? FLAME_STAGES[0];
}

export const nextFlame = (streak: number): FlameStage | null => FLAME_STAGES.find((s) => s.from > streak) ?? null;

/** What to say about the fire right now. */
export function flameLine(streak: number, studiedToday: boolean): string {
  if (streak === 0) return 'Answer one question today and your spark grows.';
  if (!studiedToday) return 'Study today to feed your fire.';
  const next = nextFlame(streak);
  if (!next) return 'Your fire is as strong as it gets.';
  const days = next.from - streak;
  return `${days} more day${days === 1 ? '' : 's'} until it becomes ${/^[AEIOU]/.test(next.name) ? 'an' : 'a'} ${next.name.toLowerCase()}.`;
}
