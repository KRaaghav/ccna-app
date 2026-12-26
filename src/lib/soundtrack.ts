// The calm rooms can play rain or a train. Everywhere else is silent. Pure rules; lib/player.ts does the playing.

export type Track = 'rain' | 'train';
export type QuietSound = Track | 'off';

const QUIET = new Set(['quiet', 'zen', 'lanterns']);

export const isQuiet = (route: string | undefined) => !!route && QUIET.has(route);

/** What the calm rooms play. Off until you pick a sound, and for anyone whose saved choice was the music older versions had. */
export const quietChoice = (s: { quietSound: string | null }): QuietSound => (s.quietSound === 'rain' || s.quietSound === 'train' ? s.quietSound : 'off');

export function trackFor(route: string | undefined, s: { quietSound: string | null }): Track | null {
  const pick = quietChoice(s);
  return isQuiet(route) && pick !== 'off' ? pick : null;
}
