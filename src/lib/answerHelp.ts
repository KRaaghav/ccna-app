// What to say after a wrong answer: what your choice really means, which parts
// of a longer answer were right, and the one fact worth remembering.

import { TOPICS_MAP } from '../data/blueprint';
import cards from '../data/flashcards.json';
import { MEANS } from '../data/glossary';
import { CHOICE_NOTES } from '../data/questions/scenarios';
import { normalizeFill } from './scoring';
import { Question, UserResponse } from './types';

const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’`"“”]/g, "'")
    .replace(/\s*<.*$/, '')
    .replace(/^(a|an|the) /, '')
    .replace(/[.'\s]+$/, '')
    .replace(/^'/, '')
    .trim();

/** Terms and commands the app already explains somewhere, by the words an option would use. */
const TERMS = new Map<string, string>();
const PORTS = new Map<string, string>();
const DISTANCES = new Map<string, string>();
for (const c of cards) {
  const fronts = c.front.split(' / ');
  const backs = c.back.split(' / ');
  if (c.deck === 'commands') TERMS.set(key(c.front), c.back);
  if (c.deck === 'acronyms' || c.deck === 'terms') {
    if (fronts.length === 1) TERMS.set(key(c.front), c.back);
    else if (fronts.length === backs.length) fronts.forEach((f, i) => TERMS.set(key(f), backs[i]));
  }
  if (c.deck === 'ad' && /^\d+$/.test(c.back)) DISTANCES.set(c.back, c.front.replace('AD: ', ''));
  if (c.deck === 'ports') for (const m of c.back.matchAll(/(TCP|UDP) (\d+)/g)) PORTS.set(`${m[1]} ${m[2]}`, c.front.replace(/ \(.*/, ''));
}
for (const [term, meaning] of Object.entries(MEANS)) TERMS.set(key(term), meaning);

/** What one option really is, or null if we have nothing useful to say. */
export function optionNote(q: Question, option: string): string | null {
  const made = CHOICE_NOTES[q.id]?.[option];
  if (made) return made;
  const port = /^(?:(tcp|udp)(?: port)? |port )?(\d+)$/i.exec(option.trim());
  if (port && /administrative distance|\bAD\b/.test(q.question)) {
    const who = DISTANCES.get(port[2]);
    return who ? `${port[2]} is the distance for ${who[0].toLowerCase() === who[0] || /^(OSPF|RIP|EIGRP|IS)/.test(who) ? who : `a ${who.toLowerCase()}`}.` : null;
  }
  if (port && /\bports?\b/i.test(q.question)) {
    const names = (port[1] ? [port[1].toUpperCase()] : /\bUDP\b/.test(q.question) ? ['UDP'] : /\bTCP\b/.test(q.question) ? ['TCP'] : ['TCP', 'UDP']).map((p) => [`${p} ${port[2]}`, PORTS.get(`${p} ${port[2]}`)]).filter((p) => p[1]);
    return names.length ? `${names[0][0]} is ${names[0][1]}.` : null;
  }
  const meaning = TERMS.get(key(option));
  if (!meaning) return null;
  // Don't repeat what the option already says.
  return /[.!?]$/.test(meaning) ? meaning : `${meaning}.`;
}

export interface Part {
  ok: boolean;
  /** A right answer you left out. */
  missed?: boolean;
  text: string;
  /** What it should have been, or what this choice really is. */
  note?: string;
}

/** Goes through your answer piece by piece. Empty when there was no answer. */
export function goThrough(q: Question, r: UserResponse | null | undefined): Part[] {
  if (r === null || r === undefined) return [];
  const note = (i: number) => optionNote(q, q.options[i]) ?? undefined;
  switch (q.type) {
    case 'single': {
      const text = q.options[r as number];
      return text ? [{ ok: r === q.answer, text, note: r === q.answer ? undefined : note(r as number) }] : [];
    }
    case 'multi': {
      const picks = r as number[];
      const right = q.answer as number[];
      if (!picks.length) return [];
      return [
        ...picks.map((i) => ({ ok: right.includes(i), text: q.options[i], note: right.includes(i) ? undefined : (note(i) ?? 'This isn’t one of the answers.') })),
        ...right.filter((i) => !picks.includes(i)).map((i) => ({ ok: false, missed: true, text: q.options[i], note: 'You left this one out.' })),
      ];
    }
    case 'order': {
      const right = q.answer as number[];
      return (r as number[]).map((i, n) => ({
        ok: right[n] === i,
        text: `${n + 1}. ${q.options[i]}`,
        note: right[n] === i ? undefined : `This is step ${right.indexOf(i) + 1}.`,
      }));
    }
    case 'match': {
      const right = q.answer as number[];
      return q.options.map((o, i) => {
        const mine = (r as number[])[i];
        const ok = mine === right[i];
        return { ok, text: ok ? `${o} → ${q.matchTargets?.[mine]}` : o, note: ok ? undefined : `You matched it with “${q.matchTargets?.[mine] ?? 'nothing'}”. It goes with “${q.matchTargets?.[right[i]]}”.` };
      });
    }
    case 'fill': {
      const typed = String((r as string[])[0] ?? '').trim();
      return typed ? [{ ok: false, text: typed, note: fillNote(typed, q.answer as string[]) ?? undefined }] : [];
    }
  }
}

/** The most likely slip in a typed answer. */
export function fillNote(typed: string, answers: string[]): string | null {
  const mine = normalizeFill(typed);
  const want = normalizeFill(answers[0]);
  const ip = /^\d+\.\d+\.\d+\.\d+$/;
  if (ip.test(want)) {
    if (!ip.test(mine.replace(/\/\d+$/, ''))) return 'This answer has to be four numbers with dots between them.';
    if (/\/\d+$/.test(mine)) return mine.replace(/\/\d+$/, '') === want ? 'The address is right. Leave out the slash and the prefix.' : null;
    const a = mine.split('.');
    const b = want.split('.');
    if (a.every((x, i) => 255 - Number(x) === Number(b[i]))) return want.startsWith('255') ? 'This is the wildcard mask. The question asks for the subnet mask.' : 'This is the subnet mask. The question asks for the wildcard mask.';
    const at = a.findIndex((x, i) => x !== b[i]);
    return at > 0 ? `The first ${at === 1 ? 'number is' : `${at} numbers are`} right. Look at number ${at + 1} again.` : null;
  }
  if (/^\/?\d+$/.test(want) && /^\/?\d+$/.test(mine)) {
    const a = Number(mine.replace('/', ''));
    const b = Number(want.replace('/', ''));
    if (a === b + 2) return 'Take away 2, for the network and broadcast addresses.';
    if (a === b * 2) return 'This is exactly double the answer.';
    if (a * 2 === b) return 'This is exactly half the answer.';
    return a < b ? 'The answer is higher.' : 'The answer is lower.';
  }
  const words = want.split(' ');
  const got = mine.split(' ');
  const same = got.findIndex((w, i) => w !== words[i]);
  if (words.length > 1 && same === -1 && got.length < words.length) return `Right so far, but it needs more after “${got[got.length - 1]}”.`;
  if (words.length > 1 && same > 0) return `Right up to “${words.slice(0, same).join(' ')}”.`;
  return null;
}

const COMMON = new Set('which what when where does that this with from into have than they them their there then only will each about other after before between same more most over also must used uses using network router switch device devices because should would could never every your address addresses'.split(' '));
const words = (s: string) => new Set((s.toLowerCase().match(/[a-z0-9][a-z0-9.+-]{2,}/g) ?? []).map((w) => w.replace(/[.-]+$/, '').replace(/(?<=[a-z]{3})s$/, '')).filter((w) => w.length > 2 && !COMMON.has(w)));

/** The key point from the topic's notes that fits this question best, if one clearly does. */
export function keyFact(q: Question): string | null {
  const topic = TOPICS_MAP.find((t) => t.section === q.topic && t.title === q.subtopic);
  if (!topic) return null;
  const answer = q.type === 'single' ? q.options[q.answer as number] : q.type === 'multi' ? (q.answer as number[]).map((i) => q.options[i]).join(' ') : q.type === 'fill' ? (q.answer as string[])[0] : q.options.join(' ');
  const strong = words(`${answer} ${q.explanation}`);
  const asked = words(q.question);
  let best: string | null = null;
  let top = 0;
  for (const p of topic.keyPoints) {
    let score = 0;
    const own = words(p);
    for (const w of own) score += strong.has(w) ? 2 : asked.has(w) ? 1 : 0;
    // A long point that only brushes past the subject isn’t worth showing.
    if (score > top && score >= own.size * 0.9) {
      top = score;
      best = p;
    }
  }
  return top >= 9 ? best : null;
}
