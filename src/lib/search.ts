// Search across everything you can study: topics, key points, commands, ports, cards and labs.

import { TOPICS_MAP } from '../data/blueprint';
import cards from '../data/flashcards.json';
import { LABS } from '../data/labs';
import { TICKETS } from '../data/tickets';
import { CHEATSHEET, PORTS } from '../data/reference';

export type HitKind = 'topic' | 'command' | 'port' | 'card' | 'lab';

export interface Hit {
  kind: HitKind;
  id: string;
  title: string;
  body: string;
  /** Exam section, when there is one. */
  section?: number;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9./+ ]+/g, ' ').replace(/\s+/g, ' ').trim();

interface Entry extends Hit {
  t: string;
  b: string;
}

const entry = (h: Hit, extra = ''): Entry => ({ ...h, t: norm(h.title), b: norm(`${h.body} ${extra}`) });

const INDEX: Entry[] = [
  ...TOPICS_MAP.map((t) => entry({ kind: 'topic', id: t.id, title: t.title, body: t.summary, section: t.section }, t.keyPoints.join(' '))),
  ...LABS.map((l) => entry({ kind: 'lab', id: l.id, title: l.title, body: l.summary })),
  ...TICKETS.map((t) => entry({ kind: 'lab', id: t.id, title: t.title, body: t.summary }, t.ticket.says)),
  ...CHEATSHEET.map((c, i) => entry({ kind: 'command', id: `cmd${i}`, title: c.cmd, body: c.what }, c.topic)),
  ...PORTS.map((p) => entry({ kind: 'port', id: `port${p.port}`, title: p.name, body: `${p.transport} ${p.port}. ${p.use}` })),
  ...cards.map((c) => entry({ kind: 'card', id: c.id, title: c.front, body: c.back })),
];

const hasWord = (text: string, w: string) => ` ${text}`.includes(` ${w}`);

/** Best matches first. Every word has to appear somewhere; titles count most. */
export function search(query: string, limit = 40): Hit[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const words = q.split(' ');
  const scored: { e: Entry; score: number }[] = [];
  for (const e of INDEX) {
    let score = 0;
    for (const w of words) {
      if (hasWord(e.t, w)) score += 10;
      else if (hasWord(e.b, w)) score += 4;
      else if (w.length > 3 && (e.t.includes(w) || e.b.includes(w))) score += 1;
      else {
        score = -1;
        break;
      }
    }
    if (score < 0) continue;
    if (e.t === q) score += 25;
    else if (e.t.startsWith(q)) score += 8;
    if (e.kind === 'topic') score += 6;
    scored.push({ e, score });
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ e }) => ({ kind: e.kind, id: e.id, title: e.title, body: e.body, section: e.section }));
}
