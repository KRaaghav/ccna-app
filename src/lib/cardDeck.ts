// Extras for the flashcards: a memory tip for every card, cards made from
// questions you missed, and which decks work with the sides swapped.

import tips from '../data/cardTips.json';
import { Flashcard, FlashDeck, Question, Topic } from './types';

/** A card as the review screen shows it. `mine` marks one made from a missed question. */
export interface StudyCard extends Flashcard {
  tip?: string;
  mine?: Topic;
}

export const MISTAKES = 'mistakes';
export type DeckId = FlashDeck | typeof MISTAKES;

export const withTip = (c: Flashcard): StudyCard => ({ ...c, tip: (tips as Record<string, string>)[c.id] });

/** Decks where knowing it backwards is worth practicing: port to protocol, meaning to command. */
const BOTH_WAYS = new Set<DeckId>(['ports', 'acronyms', 'commands', 'config']);
export const canSwap = (deck: DeckId) => BOTH_WAYS.has(deck);

export function sides(c: StudyCard, swapped: boolean): { front: string; back: string } {
  return swapped && !c.mine && canSwap(c.deck) ? { front: c.back, back: c.front } : { front: c.front, back: c.back };
}

const LONGEST = { front: 190, back: 110, tip: 230 };
/** Questions that only make sense with the choices, or a picture, in front of you. */
const NEEDS_CHOICES = /\b(of these|following|which (statement|address|json|two|three|line|list|option|choice|pair|one)|best describes|shown|this (list|output|config|line|table|loop|code)|these)\b/i;

/** A question you missed as a card, or null if it wouldn't work as one. */
export function mistakeCard(q: Question): StudyCard | null {
  if (q.exhibit || (q.type !== 'single' && q.type !== 'fill')) return null;
  const back = q.type === 'single' ? q.options[q.answer as number] : (q.answer as string[])[0];
  if (q.question.length > LONGEST.front || back.length > LONGEST.back || NEEDS_CHOICES.test(q.question)) return null;
  return { id: `q:${q.id}`, deck: 'terms', front: q.question, back, tip: firstSentences(q.explanation, LONGEST.tip), mine: q.topic };
}

export const mistakeCards = (questions: Question[]): StudyCard[] => questions.map(mistakeCard).filter((c): c is StudyCard => !!c);

/** As many whole sentences as fit, and always at least one. */
export function firstSentences(text: string, max: number): string {
  if (text.length <= max) return text;
  let out = '';
  for (const s of text.split(/(?<=[.?!])\s+(?=[A-Z0-9"“])/)) {
    if (out && out.length + s.length + 1 > max) break;
    out = out ? `${out} ${s}` : s;
  }
  return out;
}
