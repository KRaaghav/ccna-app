// Pip's offline brain. Without the AI server, Pip still answers inside the app
// by searching Uplink's own study material (topic key points, flashcards,
// question explanations, the command cheat sheet and the port list) and
// building a short answer from the best matches. No account or internet needed.
//
// Ranking is BM25, the classic search-engine formula: words that are rare in
// the material count more, and very long passages don't win just by being long.

import { StudyTopic, TOPICS_MAP } from '../data/blueprint';
import flashcards from '../data/flashcards.json';
import { BUNDLED_QUESTIONS } from '../data/questions';
import { CHEATSHEET, PORTS } from '../data/reference';

type Kind = 'point' | 'card' | 'explain' | 'command' | 'port';

interface Doc {
  kind: Kind;
  text: string;
  /** Words used for matching (may include more than what's shown). */
  terms: string[];
  topicId?: string;
}

const STOP = new Set(
  'a an the is are was were be been of to in on at for and or but with by as it its this that these those what which who how why when where do does did can could should would i me my you your we our they them there here about into from than then so if not no yes please tell explain mean means meaning difference between vs versus use used using'.split(
    ' ',
  ),
);

/** Lowercase words; keeps things like "802.1q", "/24" and "ipv6" intact. */
export function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[“”"'’?!,;:()[\]{}]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[.\-/]+|[.\-]+$/g, ''))
    .filter((w) => w && !STOP.has(w))
    .map((w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)); // plurals
}

let INDEX: { docs: Doc[]; df: Map<string, number>; avgLen: number } | null = null;

function topicFor(section: number, subtopic: string): StudyTopic | undefined {
  return TOPICS_MAP.find((t) => t.section === section && t.title === subtopic);
}

function buildIndex() {
  const docs: Doc[] = [];
  for (const t of TOPICS_MAP) {
    for (const p of t.keyPoints) docs.push({ kind: 'point', text: p, terms: tokenize(`${t.title} ${p}`), topicId: t.id });
  }
  for (const c of flashcards) docs.push({ kind: 'card', text: `${c.front}: ${c.back}`, terms: tokenize(`${c.front} ${c.back}`) });
  for (const q of BUNDLED_QUESTIONS) {
    const t = topicFor(q.topic, q.subtopic);
    docs.push({ kind: 'explain', text: q.explanation, terms: tokenize(`${q.subtopic} ${q.question} ${q.explanation}`), topicId: t?.id });
  }
  for (const c of CHEATSHEET) docs.push({ kind: 'command', text: `\`${c.cmd}\`: ${c.what}`, terms: tokenize(`${c.topic} ${c.cmd} ${c.what} command`) });
  for (const p of PORTS) docs.push({ kind: 'port', text: `${p.name} uses ${p.transport} ${p.port} (${p.use}).`, terms: tokenize(`${p.name} ${p.port} ${p.transport} port ${p.use}`) });
  const df = new Map<string, number>();
  for (const d of docs) for (const w of new Set(d.terms)) df.set(w, (df.get(w) ?? 0) + 1);
  const avgLen = docs.reduce((s, d) => s + d.terms.length, 0) / docs.length;
  return { docs, df, avgLen };
}

function index() {
  INDEX ??= buildIndex();
  return INDEX;
}

export interface Hit {
  doc: Doc;
  score: number;
}

export function search(query: string, limit = 8): Hit[] {
  const { docs, df, avgLen } = index();
  const q = [...new Set(tokenize(query))];
  if (!q.length) return [];
  const N = docs.length;
  const k1 = 1.2;
  const b = 0.75;
  const hits: Hit[] = [];
  for (const d of docs) {
    let score = 0;
    for (const w of q) {
      const tf = d.terms.filter((x) => x === w).length;
      if (!tf) continue;
      const n = df.get(w) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.terms.length) / avgLen)));
    }
    if (score > 0) hits.push({ doc: d, score });
  }
  return hits.sort((a, b2) => b2.score - a.score).slice(0, limit);
}

export interface PipReply {
  text: string;
  /** Study topic Pip suggests opening. */
  topicId?: string;
  /** True when Pip found nothing useful. */
  unsure?: boolean;
}

const EXAMPLES = ['What is a VLAN?', 'How is the OSPF DR elected?', 'What port does SSH use?', 'What does PAT do?'];

/** Builds Pip's offline answer. */
export function pipAnswer(question: string): PipReply {
  const raw = question.trim().toLowerCase();
  if (/^(hi|hey|hello|yo|sup|hiya)\b/.test(raw) && raw.split(/\s+/).length <= 3) {
    return { text: `Hi! 👋 Ask me about any CCNA topic. For example: “${EXAMPLES[0]}” or “${EXAMPLES[2]}”` };
  }
  if (/^(thanks|thank you|thx|ty)\b/.test(raw)) return { text: 'Anytime! Keep going, you’re doing great. 💪' };

  const hits = search(question, 12);
  // If most of the question's words never appear in the study material, it's off-topic.
  const words = [...new Set(tokenize(question))];
  const known = words.filter((w) => index().df.has(w)).length;
  if (!hits.length || hits[0].score < 2.5 || known / Math.max(1, words.length) < 0.5) {
    return {
      unsure: true,
      text: `Hmm, I’m not sure about that one. I know the CCNA topics in this app, so try asking something like “${EXAMPLES[1]}” or “${EXAMPLES[3]}”`,
    };
  }

  // The topic with the most matching weight is the one to point to.
  const topicScore = new Map<string, number>();
  for (const h of hits) if (h.doc.topicId) topicScore.set(h.doc.topicId, (topicScore.get(h.doc.topicId) ?? 0) + h.score);
  const topicId = [...topicScore.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topic = topicId ? TOPICS_MAP.find((t) => t.id === topicId) : undefined;

  // Up to 3 distinct facts, best first, preferring short and clear ones.
  const facts: string[] = [];
  const seen = new Set<string>();
  for (const h of hits) {
    const key = h.doc.text.slice(0, 60);
    if (seen.has(key)) continue;
    seen.add(key);
    facts.push(h.doc.text);
    if (facts.length === 3) break;
  }

  const intro = topic ? `Here’s the short version on ${topic.title}:` : 'Here’s what I found:';
  const outro = topic ? '\n\nTap below to open the full topic and try its quick check.' : '';
  return { text: `${intro}\n\n${facts.map((f) => `• ${f}`).join('\n')}${outro}`, topicId };
}
