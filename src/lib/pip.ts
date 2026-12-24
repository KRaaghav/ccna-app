// Pip's offline brain. Without the AI server, Pip still answers inside the app
// by searching Uplink's own study material (topic key points, flashcards,
// question explanations, the command cheat sheet and the port list) and
// building a short answer from the best matches. No account or internet needed.
//
// Ranking is BM25, the classic search-engine formula: words that are rare in
// the material count more, and very long passages don't win just by being long.
//
// Pip is forgiving and chatty on purpose:
// - Typos are fixed by matching each unknown word to the closest word Pip knows
//   (edit distance), so "opsf neigbor" finds OSPF neighbors.
// - A small memory lets follow-ups work: "more", "simpler", "quiz me", and
//   answering a quiz with "b".
// - Phrases are picked from pools and never repeat back to back.

import { StudyTopic, TOPICS_MAP } from '../data/blueprint';
import flashcards from '../data/flashcards.json';
import { BUNDLED_QUESTIONS } from '../data/questions';
import { CHEATSHEET, PORTS } from '../data/reference';
import { typoDistance } from './fuzzy';
import { dateSeed, mixChoices } from './quizBuilder';
import { Rng, seeded, shuffle } from './random';
import { Question } from './types';

type Kind = 'point' | 'card' | 'explain' | 'command' | 'port';

interface Doc {
  kind: Kind;
  text: string;
  /** Words used for matching (may include more than what's shown). */
  terms: string[];
  topicId?: string;
}

const STOP = new Set(
  'a an the is are was were be been of to in on at for and or but with by as it its this that these those what which who how why when where do does did can could should would i me my you your we our they them there here about into from than then so if not no yes please tell explain mean means meaning difference between vs versus use used using whats wat wut whta waht hw hwo im u ur pls plz thx dose doe teh tht wht wich wen y r'.split(
    ' ',
  ),
);

// Common ways students write things, mapped to the words the study notes use.
const ALIASES: [RegExp, string][] = [
  [/\bspanning[\s-]*tree\b/g, 'stp spanning tree'],
  [/\bwi[\s-]?fi\b/g, 'wireless wlan'],
  [/\baccess[\s-]*lists?\b/g, 'acl access list'],
  [/\bv[\s-]lans?\b/g, 'vlan'],
  [/\bsub[\s-]nets?\b/g, 'subnet'],
  [/\bether[\s-]channel\b/g, 'etherchannel'],
  [/\bport[\s-]fast\b/g, 'portfast'],
  [/\bsecure shell\b/g, 'ssh'],
  [/\bdefault gw\b/g, 'default gateway'],
  [/\bgw\b/g, 'gateway'],
  [/\bip ?v ?6\b/g, 'ipv6'],
  [/\bip ?v ?4\b/g, 'ipv4'],
  [/\bmac add?r?e?s?s?\b/g, 'mac address'],
];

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

function applyAliases(s: string): string {
  let out = s.toLowerCase();
  for (const [re, to] of ALIASES) out = out.replace(re, to);
  return out;
}

let INDEX: { docs: Doc[]; df: Map<string, number>; avgLen: number; vocab: string[] } | null = null;

function topicFor(section: number, subtopic: string): StudyTopic | undefined {
  return TOPICS_MAP.find((t) => t.section === section && t.title === subtopic);
}

function buildIndex() {
  const docs: Doc[] = [];
  for (const t of TOPICS_MAP) {
    for (const p of t.keyPoints) docs.push({ kind: 'point', text: p, terms: tokenize(`${t.title} ${p}`), topicId: t.id });
  }
  for (const c of flashcards) docs.push({ kind: 'card', text: `${c.front}: ${c.back}`, terms: tokenize(`${c.front} ${c.back}`) });
  for (const q of BUNDLED_QUESTIONS.filter((x) => !x.id.startsWith('g-'))) {
    const t = topicFor(q.topic, q.subtopic);
    docs.push({ kind: 'explain', text: q.explanation, terms: tokenize(`${q.subtopic} ${q.question} ${q.explanation}`), topicId: t?.id });
  }
  for (const c of CHEATSHEET) docs.push({ kind: 'command', text: `\`${c.cmd}\`: ${c.what}`, terms: tokenize(`${c.topic} ${c.cmd} ${c.what} command`) });
  for (const p of PORTS) docs.push({ kind: 'port', text: `${p.name} uses ${p.transport} ${p.port} (${p.use}).`, terms: tokenize(`${p.name} ${p.port} ${p.transport} port ${p.use}`) });
  const df = new Map<string, number>();
  for (const d of docs) for (const w of new Set(d.terms)) df.set(w, (df.get(w) ?? 0) + 1);
  const avgLen = docs.reduce((s, d) => s + d.terms.length, 0) / docs.length;
  // Words that typos can be corrected to: plain words, not numbers or addresses.
  const vocab = [...df.keys()].filter((w) => /^[a-z][a-z0-9-]{2,}$/.test(w));
  return { docs, df, avgLen, vocab };
}

function index() {
  INDEX ??= buildIndex();
  return INDEX;
}

/** Closest known word for a likely typo, or null if nothing is close enough. */
export function correctWord(w: string): string | null {
  const { df, vocab } = index();
  if (df.has(w) || !/^[a-z]{3,}$/.test(w)) return null;
  // A cut-off word ("elect" for "election"): take the most common completion.
  if (w.length >= 4) {
    const done = vocab.filter((v) => v.startsWith(w) && v.length <= w.length + 5).sort((a, b) => (df.get(b) ?? 0) - (df.get(a) ?? 0))[0];
    if (done) return done;
  }
  // Short words allow one typo; longer words allow two.
  const max = w.length <= 5 ? 1 : 2;
  let best: string | null = null;
  let bestD = max + 1;
  let bestDf = 0;
  for (const v of vocab) {
    if (Math.abs(v.length - w.length) > max) continue;
    // Typos rarely change the first letter; skip those unless it's a swap of the first two.
    if (v[0] !== w[0] && !(v[0] === w[1] && v[1] === w[0])) continue;
    const d = typoDistance(w, v, max);
    const n = df.get(v) ?? 0;
    if (d < bestD || (d === bestD && n > bestDf)) {
      best = v;
      bestD = d;
      bestDf = n;
    }
  }
  return bestD <= max ? best : null;
}

/** Fixes aliases and typos. Returns the cleaned words and what was changed. */
export function understand(query: string): { words: string[]; fixes: [string, string][] } {
  const words: string[] = [];
  const fixes: [string, string][] = [];
  for (const w of tokenize(applyAliases(query))) {
    const fixed = correctWord(w);
    if (fixed) {
      // Completing a cut-off word isn't worth mentioning; a real typo fix is.
      if (!fixed.startsWith(w)) fixes.push([w, fixed]);
      words.push(fixed);
    } else words.push(w);
  }
  return { words, fixes };
}

export { typoDistance };

export interface Hit {
  doc: Doc;
  score: number;
}

/** Ranks docs. Docs that start with one of the words (a definition) get a boost. */
function rank(q: string[], limit: number, boost = 1.6): Hit[] {
  const { docs, df, avgLen } = index();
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
    if (score > 0) {
      const head = d.text.toLowerCase();
      if ((d.kind === 'card' || d.kind === 'point' || d.kind === 'port') && q.some((w) => head.startsWith(w + ' ') || head.startsWith(w + ':') || head.startsWith(w + ' ('))) score *= boost;
      hits.push({ doc: d, score });
    }
  }
  return hits.sort((a, b2) => b2.score - a.score).slice(0, limit);
}

export function search(query: string, limit = 8): Hit[] {
  return rank([...new Set(understand(query).words)], limit);
}

// ---------- Personality ----------

export type PipMood = 'happy' | 'thinking' | 'cheer' | 'calm';

export interface PipReply {
  text: string;
  /** Study topic Pip suggests opening. */
  topicId?: string;
  /** A screen Pip suggests (e.g. the zen break). */
  action?: { label: string; route: '/zen' | '/lanterns' | '/flashcards' | '/subnet' };
  /** Quick replies to show as chips under the message. */
  chips?: string[];
  mood?: PipMood;
  /** True when Pip found nothing useful. */
  unsure?: boolean;
}

/** What Pip remembers within one chat, so follow-ups make sense. */
export interface PipMemory {
  lastWords?: string[];
  lastTopicId?: string;
  shown: string[];
  quiz?: { id: string; topicId?: string };
  quizRight: number;
  recent: string[];
}

export function newPipMemory(): PipMemory {
  return { shown: [], quizRight: 0, recent: [] };
}

const P = {
  intro: [
    'Ooh, good one!',
    'Beep boop, found it!',
    'Okay, here’s the scoop:',
    'Love this question.',
    'Let me light this up for you',
    'Got you!',
    'Here’s the short version:',
    'Ah, a classic!',
    '*antenna wiggles* I know this one!',
    'Easy peasy, here goes:',
  ],
  topicIntro: [
    'Here’s the gist of {t}:',
    'Okay, {t} in a nutshell:',
    '{t}, coming right up!',
    'Let’s untangle {t} together:',
    'The key bits of {t}:',
  ],
  outro: [
    'Want the full topic? Tap below.',
    'Tap below to open the topic and try its quick check.',
    'Say “more” for extra details, or “quiz me” to test yourself!',
    'You’ve got this!',
    'Try “simpler” if that was a lot.',
    '',
  ],
  more: ['Ooh, curious! Here’s more:', 'Digging deeper… ⛏', 'More goodies:', 'Here’s the next layer:'],
  noMore: ['That’s everything I have on that one! Try the full topic for the deep dive.', 'I’m all out of notes on that! Want me to quiz you instead?'],
  simpler: ['Okay, super simple version:', 'In one breath:', 'Tiny version:', 'Simply put:'],
  fixes: ['(I read that as “{f}”, hope that’s right!)', '(Psst, I think you meant “{f}”.)', '(Fixed a typo for you: “{f}”.)'],
  hi: [
    'Hi hi! I’m Pip. Ask me any CCNA thing, like “what is a VLAN?”',
    'Hey there! Ready to learn something cool? Ask me about a topic, a command or a port.',
    'Hello, friend! What are we studying today?',
    '*happy beeps* Hi! Try “quiz me” or ask a question.',
  ],
  howAreYou: ['Fully charged and happy to help! What are we learning?', 'Beeping along nicely, thanks! How’s studying going?', 'I’m great! Even better when we learn stuff together.'],
  thanks: ['Anytime!', 'Happy to help! Keep going, you’re doing great.', 'Yay! *happy beeps*', 'You’re welcome! Ask me anything else.'],
  bye: ['Bye for now! Great work today.', 'See you soon! Don’t forget your flashcards. 🃏', 'Catch you later, network wizard!'],
  who: [
    'I’m Pip, your little study robot! I know everything in Uplink’s notes: topics, commands, ports and more. I can explain things, keep it simple, or quiz you.',
  ],
  help: [
    'Here’s what I can do:\n• Explain a topic: “what is OSPF?”\n• Compare things: “TCP vs UDP”\n• Ports and commands: “what port is SSH?”\n• Quiz you: “quiz me on VLANs”\n• Follow-ups: “more” or “simpler”\nTypos are fine, I’ll figure it out!',
  ],
  stressed: [
    'Hey, it’s okay. Studying is hard, and you’re already doing the work. Want to take a slow breath with me first?',
    'Totally normal to feel that way. You don’t have to learn it all today. A tiny break can really help.',
    'Deep breath. One topic at a time is plenty. Want a calm break, then we’ll do one small thing together?',
  ],
  joke: [
    'Why did the router break up with the switch? It needed more space… address space.',
    'I’d tell you a UDP joke, but you might not get it.',
    'Why do network engineers love nature? Because of all the trees. Spanning trees.',
    'There are 10 kinds of people: those who understand binary and those who don’t.',
    'A TCP packet walks into a bar: “I’d like a beer.” Bartender: “You’d like a beer?” “Yes, a beer.”',
  ],
  unsure: [
    'Hmm, my circuits are stumped on that one.',
    'Ooh, that one’s not in my notes!',
    '*confused beep* I’m not sure about that.',
    'I don’t want to guess on that one.',
  ],
  right: ['Yes! That’s right!', 'Nailed it!', 'Correct! *happy beeps*', 'You got it!', 'Woohoo, right answer!'],
  wrong: ['Not quite, but good try!', 'Close! Let’s look at it together.', 'Oops, not this time. That’s how we learn!', 'Almost! Here’s the trick:'],
  quizIntro: ['Pop quiz!', 'Quiz time!', 'Here’s one for you:', 'Let’s see what you know!'],
};

/** Picks a phrase, avoiding ones used recently in this chat. */
function pick(pool: string[], mem: PipMemory, rng: Rng): string {
  const fresh = pool.filter((p) => !mem.recent.includes(p));
  const choice = (fresh.length ? fresh : pool)[Math.floor(rng() * (fresh.length || pool.length))];
  mem.recent = [...mem.recent.slice(-12), choice];
  return choice;
}

const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w)\}/g, (_, k) => vars[k] ?? '');

// ---------- Intents ----------

const RE = {
  hi: /^(hi+|hey+|hello+|helo|yo|sup|hiya|howdy|hai|heya|good (morning|afternoon|evening))\b/,
  howAreYou: /\b(how (are|r) (you|u)|how'?s it going|hru|wyd)\b/,
  thanks: /^(thanks|thank you|thank u|thx|ty|tysm|cheers|appreciate)/,
  bye: /^(bye|goodbye|cya|see ya|later|gn|good night)\b/,
  who: /\b(who are you|who r u|what are you|your name)\b/,
  help: /^(help|\?|what can you do|commands|how do (i|you) use)/,
  stressed: /\b(stress|stressed|anxious|anxiety|overwhelm|overwhelmed|panic|tired|exhausted|burn(ed|t)? ?out|give up|can'?t do this|hate this|so hard|too hard|scared|nervous|worried)\b/,
  joke: /\b(joke|funny|make me laugh|pun)\b/,
  more: /^(more|tell me more|go on|continue|keep going|and\??|what else|anything else|more please|elaborate|expand)\b/,
  simpler: /\b(simpler|simple|eli5|eli15|easier|dumb it down|in simple terms|explain like|i don'?t (get|understand) (it|that)|confused|huh\??$|what\??$)/,
  quiz: /\b(quiz|test me|question me|ask me|practice question|pop quiz)\b/,
  vs: /\s(?:vs\.?|versus|or|compared to|and)\s/,
  study: /\b(what should i (study|learn|do)|where (do|should) i start|study next|recommend)\b/,
};

function topicMatching(words: string[]): StudyTopic | undefined {
  if (!words.length) return undefined;
  const score = new Map<string, number>();
  for (const h of rank(words, 15)) if (h.doc.topicId) score.set(h.doc.topicId, (score.get(h.doc.topicId) ?? 0) + h.score);
  const id = [...score.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return id ? TOPICS_MAP.find((t) => t.id === id) : undefined;
}

/** A question with its choices mixed the same way every time, so asking and grading agree. */
export function quizQuestion(id?: string): Question | undefined {
  const q = BUNDLED_QUESTIONS.find((x) => x.id === id);
  return q && mixChoices(q, seeded(dateSeed(q.id)));
}

function askQuiz(words: string[], mem: PipMemory, rng: Rng): PipReply {
  const topic = words.length ? topicMatching(words) : mem.lastTopicId ? TOPICS_MAP.find((t) => t.id === mem.lastTopicId) : undefined;
  const pool = BUNDLED_QUESTIONS.filter((q) => q.type === 'single' && !q.exhibit && (!topic || (q.topic === topic.section && q.subtopic === topic.title)));
  const q = quizQuestion(shuffle(pool.length ? pool : BUNDLED_QUESTIONS.filter((x) => x.type === 'single' && !x.exhibit), rng)[0].id)!;
  mem.quiz = { id: q.id, topicId: topic?.id };
  const letters = q.options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join('\n');
  return {
    text: `${pick(P.quizIntro, mem, rng)}${topic ? ` (${topic.title})` : ''}\n\n${q.question}\n\n${letters}\n\nTap a letter or type your answer.`,
    chips: q.options.map((_, i) => String.fromCharCode(65 + i)),
    mood: 'thinking',
  };
}

/** Works out which option the student meant: a letter, a number or (fuzzy) option text. */
function quizChoice(raw: string, q: Question): number | null {
  const t = raw.trim().toLowerCase().replace(/[.)!]+$/, '');
  const m = t.match(/^(?:option |answer |its |it'?s |i think )?([a-e])$/);
  if (m) return m[1].charCodeAt(0) - 97;
  if (/^[1-5]$/.test(t)) return Number(t) - 1;
  let best = -1;
  let bestD = Infinity;
  q.options.forEach((o, i) => {
    const d = typoDistance(t, o.toLowerCase(), 4);
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  });
  return bestD <= Math.max(1, Math.floor(t.length / 5)) ? best : null;
}

function gradeQuiz(raw: string, mem: PipMemory, rng: Rng): PipReply | null {
  const q = quizQuestion(mem.quiz?.id);
  if (!q) return null;
  const choice = quizChoice(raw, q);
  if (choice === null || choice >= q.options.length) return null;
  const topicId = mem.quiz?.topicId ?? topicFor(q.topic, q.subtopic)?.id;
  mem.quiz = undefined;
  const right = choice === q.answer;
  if (right) mem.quizRight += 1;
  const streak = right && mem.quizRight >= 2 ? ` That’s ${mem.quizRight} in a row!` : '';
  if (!right) mem.quizRight = 0;
  return {
    text: `${pick(right ? P.right : P.wrong, mem, rng)}${streak}${right ? '' : `\n\nThe answer is ${String.fromCharCode(65 + (q.answer as number))}) ${q.options[q.answer as number]}.`}\n\n${q.explanation}`,
    topicId,
    chips: ['Another one!', 'Explain more'],
    mood: right ? 'cheer' : 'calm',
  };
}

/** Up to `n` facts not shown yet in this chat, best first. */
function freshFacts(hits: Hit[], mem: PipMemory, n: number, preferShort = false): string[] {
  const list = preferShort ? [...hits].sort((a, b) => a.doc.text.length / a.score - b.doc.text.length / b.score) : hits;
  const out: string[] = [];
  for (const h of list) {
    const key = h.doc.text.slice(0, 60);
    if (mem.shown.includes(key) || out.some((o) => o.slice(0, 60) === key)) continue;
    out.push(h.doc.text);
    if (out.length === n) break;
  }
  mem.shown = [...mem.shown, ...out.map((o) => o.slice(0, 60))].slice(-60);
  return out;
}

function topicOf(hits: Hit[]): StudyTopic | undefined {
  const topicScore = new Map<string, number>();
  for (const h of hits) if (h.doc.topicId) topicScore.set(h.doc.topicId, (topicScore.get(h.doc.topicId) ?? 0) + h.score);
  const id = [...topicScore.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return id ? TOPICS_MAP.find((t) => t.id === id) : undefined;
}

function fixNote(fixes: [string, string][], mem: PipMemory, rng: Rng): string {
  if (!fixes.length) return '';
  return `\n\n${fill(pick(P.fixes, mem, rng), { f: fixes.map((f) => f[1]).join(', ') })}`;
}

/** Builds Pip's offline answer. Pass the same memory for every message in a chat. */
export function pipAnswer(question: string, mem: PipMemory = newPipMemory(), rng: Rng = Math.random): PipReply {
  const raw = question.trim().toLowerCase();
  const short = raw.split(/\s+/).length <= 4;

  // Answering an open quiz question comes first.
  if (mem.quiz) {
    const graded = gradeQuiz(raw, mem, rng);
    if (graded) return graded;
    if (/^(skip|idk|i don'?t know|pass|no idea|give up)\b/.test(raw)) {
      const q = quizQuestion(mem.quiz?.id);
      mem.quiz = undefined;
      if (q) return { text: `No worries! It’s ${String.fromCharCode(65 + (q.answer as number))}) ${q.options[q.answer as number]}.\n\n${q.explanation}`, chips: ['Another one!'], mood: 'calm' };
    }
    mem.quiz = undefined;
  }

  if (RE.thanks.test(raw)) return { text: pick(P.thanks, mem, rng), mood: 'cheer' };
  if (RE.bye.test(raw) && short) return { text: pick(P.bye, mem, rng), mood: 'happy' };
  if (RE.who.test(raw)) return { text: pick(P.who, mem, rng), chips: ['Quiz me', 'What can you do?'], mood: 'happy' };
  if (RE.help.test(raw)) return { text: pick(P.help, mem, rng), chips: ['Quiz me', 'What is a VLAN?', 'TCP vs UDP'], mood: 'happy' };
  if (RE.howAreYou.test(raw)) return { text: pick(P.howAreYou, mem, rng), mood: 'cheer' };
  if (RE.hi.test(raw) && short) return { text: pick(P.hi, mem, rng), chips: ['Quiz me', 'What can you do?'], mood: 'happy' };
  if (RE.stressed.test(raw)) {
    return { text: pick(P.stressed, mem, rng), action: { label: 'Take a calm break', route: '/lanterns' }, chips: ['Quiz me on something easy', 'Tell me a joke'], mood: 'calm' };
  }
  if (RE.joke.test(raw)) return { text: pick(P.joke, mem, rng), chips: ['Another joke', 'Quiz me'], mood: 'cheer' };
  if (/^another joke/.test(raw)) return { text: pick(P.joke, mem, rng), mood: 'cheer' };
  if (RE.study.test(raw)) {
    return { text: 'Great question! The “Continue studying” card on Home always picks your best next step. Or warm up right here:', chips: ['Quiz me'], mood: 'happy' };
  }

  const { words, fixes } = understand(raw);

  if (RE.quiz.test(raw) || /^another( one)?/.test(raw)) {
    const topicWords = words.filter((w) => !['quiz', 'test', 'question', 'ask', 'practice', 'pop', 'easy', 'something', 'another', 'one'].includes(w));
    return askQuiz(topicWords, mem, rng);
  }

  // Follow-ups reuse what we were just talking about.
  if ((RE.more.test(raw) && short) || /^explain more/.test(raw)) {
    if (!mem.lastWords) return { text: 'More about what? Ask me a topic first!', mood: 'thinking' };
    const facts = freshFacts(rank(mem.lastWords, 20), mem, 3);
    if (!facts.length) return { text: pick(P.noMore, mem, rng), topicId: mem.lastTopicId, chips: ['Quiz me'], mood: 'calm' };
    return { text: `${pick(P.more, mem, rng)}\n\n${facts.map((f) => `• ${f}`).join('\n')}`, topicId: mem.lastTopicId, chips: ['More', 'Quiz me on this'], mood: 'happy' };
  }
  if (RE.simpler.test(raw) && short && mem.lastWords) {
    const facts = freshFacts(rank(mem.lastWords, 20), { ...mem, shown: [] }, 1, true);
    return { text: `${pick(P.simpler, mem, rng)}\n\n${facts[0] ?? 'It’s one idea at a time, and you’re getting there!'}`, topicId: mem.lastTopicId, chips: ['Quiz me on this'], mood: 'calm' };
  }

  // "X vs Y": a quick fact about each side.
  const sides = raw.split(RE.vs).filter((p) => p.trim());
  if (/\b(vs\.?|versus|difference|compare|compared)\b/.test(raw) && sides.length === 2) {
    const cleaned = sides.map((side) => understand(side.replace(/\b(difference between|difference|compare|what'?s the|what is the)\b/g, '')).words);
    // "standard vs extended acl": the shared noun belongs to both sides.
    if (cleaned[0].length === 1 && cleaned[1].length > 1) cleaned[0].push(cleaned[1][cleaned[1].length - 1]);
    const parts = cleaned.map((ws) => {
      const u = { words: ws };
      const fact = freshFacts(rank(u.words, 6), mem, 1)[0];
      return { name: u.words.join(' ').toUpperCase(), fact };
    });
    if (parts.every((p) => p.fact)) {
      mem.lastWords = words;
      const topic = topicOf(rank(words, 12));
      mem.lastTopicId = topic?.id;
      return {
        text: `${pick(P.intro, mem, rng)}\n\n${parts.map((p) => `• ${p.name}: ${p.fact}`).join('\n')}${fixNote(fixes, mem, rng)}`,
        topicId: topic?.id,
        chips: ['More', 'Quiz me on this'],
        mood: 'happy',
      };
    }
  }

  // "What is X?" leads with X's definition.
  const defining = /^(what'?s|whats|wats|wat is|what is|what are|what does|define|meaning of)\b/.test(raw);
  const hits = rank([...new Set(words)], 12, defining ? 3 : 1.6);
  // If most of the question's words never appear in the study material, it's off-topic.
  const known = words.filter((w) => index().df.has(w)).length;
  if (!hits.length || hits[0].score < 2.5 || known / Math.max(1, words.length) < 0.5) {
    const guess = known / Math.max(1, words.length) >= 0.4 ? topicMatching(words.filter((w) => index().df.has(w))) : undefined;
    return {
      unsure: true,
      text: `${pick(P.unsure, mem, rng)} I know the CCNA stuff in this app${guess ? `. Did you mean something about ${guess.title}?` : ', so try asking about a topic, a command or a port!'}`,
      topicId: guess?.id,
      chips: guess ? [`What is ${guess.title}?`, 'Quiz me'] : ['What can you do?', 'Quiz me'],
      mood: 'thinking',
    };
  }

  const topic = topicOf(hits);
  mem.lastWords = [...new Set(words)];
  mem.lastTopicId = topic?.id;
  const facts = freshFacts(hits, { ...mem, shown: [] }, 3);
  mem.shown = [...mem.shown, ...facts.map((f) => f.slice(0, 60))].slice(-60);

  const intro = topic && rng() < 0.6 ? fill(pick(P.topicIntro, mem, rng), { t: topic.title }) : pick(P.intro, mem, rng);
  const outro = pick(P.outro, mem, rng);
  return {
    text: `${intro}\n\n${facts.map((f) => `• ${f}`).join('\n')}${outro ? `\n\n${outro}` : ''}${fixNote(fixes, mem, rng)}`,
    topicId: topic?.id,
    chips: ['More', 'Simpler', 'Quiz me on this'],
    mood: 'happy',
  };
}
