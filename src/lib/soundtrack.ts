// Which sound belongs on which screen. Pure rules; lib/player.ts does the playing.

export type Track = 'day' | 'night' | 'rain' | 'train';
export type QuietSound = 'music' | 'rain' | 'train' | 'off';

/** The calm rooms, which have their own sound choice. */
const QUIET = new Set(['quiet', 'zen', 'lanterns']);

export const isQuiet = (route: string | undefined) => !!route && QUIET.has(route);

/** What the Quiet car plays: your choice there, or whatever the music setting says. */
export const quietChoice = (s: { music: boolean; quietSound: QuietSound | null }): QuietSound => s.quietSound ?? (s.music ? 'music' : 'off');

/** Mock and section exams are silent, like the real one. */
const isExam = (route: string | undefined, mode: string | undefined) => route === 'quiz' && (mode === 'exam' || mode === 'section');

export function trackFor(at: { route?: string; mode?: string }, s: { music: boolean; quietSound: QuietSound | null }): Track | null {
  if (isQuiet(at.route)) {
    const pick = quietChoice(s);
    return pick === 'off' ? null : pick === 'music' ? 'night' : pick;
  }
  if (!s.music || isExam(at.route, at.mode)) return null;
  return 'day';
}
