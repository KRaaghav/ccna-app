import tips from '../src/data/cardTips.json';
import flashcards from '../src/data/flashcards.json';
import { BUNDLED_QUESTIONS } from '../src/data/questions';
import { canSwap, firstSentences, mistakeCard, mistakeCards, sides, withTip } from '../src/lib/cardDeck';
import { quietChoice, trackFor } from '../src/lib/soundtrack';
import { Flashcard } from '../src/lib/types';

describe('card tips', () => {
  const all = tips as Record<string, string>;
  it('has one for every card, and it adds something', () => {
    expect(Object.keys(all).sort()).toEqual(flashcards.map((c) => c.id).sort());
    for (const c of flashcards) {
      expect(`${c.id} ${all[c.id]}`).toMatch(/[.?”"]$/);
      expect(all[c.id].length).toBeLessThan(140);
      expect(all[c.id].toLowerCase()).not.toBe(c.back.toLowerCase());
    }
    expect(new Set(Object.values(all)).size).toBe(flashcards.length);
  });
});

describe('cards from mistakes', () => {
  it('makes cards that stand on their own', () => {
    const cards = mistakeCards(BUNDLED_QUESTIONS);
    expect(cards.length).toBeGreaterThan(300);
    for (const c of cards) {
      expect(c.id.startsWith('q:')).toBe(true);
      expect(c.front.length + c.back.length).toBeLessThanOrEqual(300);
      expect(c.tip).toBeTruthy();
      expect(c.front).not.toMatch(/of these|following/i);
    }
  });
  it('skips questions that need a picture or several answers', () => {
    const exhibit = BUNDLED_QUESTIONS.find((q) => q.exhibit && q.type === 'single')!;
    const multi = BUNDLED_QUESTIONS.find((q) => q.type === 'multi')!;
    expect(mistakeCard(exhibit)).toBeNull();
    expect(mistakeCard(multi)).toBeNull();
  });
  it('cuts long explanations between sentences', () => {
    expect(firstSentences('One two. Three four. Five.', 20)).toBe('One two. Three four.');
    expect(firstSentences('Short.', 20)).toBe('Short.');
  });
});

describe('swapping sides', () => {
  const ssh = withTip(flashcards.find((c) => c.id === 'p-02') as Flashcard);
  it('turns a card over only in decks where that works', () => {
    expect(sides(ssh, true)).toEqual({ front: 'TCP 22', back: 'SSH' });
    expect(sides(ssh, false).front).toBe('SSH');
    expect(canSwap('ad')).toBe(false);
    expect(sides({ ...ssh, mine: 1 }, true).front).toBe('SSH');
  });
});

describe('what plays where', () => {
  const on = { music: true, quietSound: null };
  it('uses the night piece in the calm rooms and the day piece elsewhere', () => {
    expect(trackFor({ route: '(tabs)' }, on)).toBe('day');
    for (const route of ['quiet', 'zen', 'lanterns']) expect(trackFor({ route }, on)).toBe('night');
  });
  it('is silent in exams but not in practice', () => {
    expect(trackFor({ route: 'quiz', mode: 'exam' }, on)).toBeNull();
    expect(trackFor({ route: 'quiz', mode: 'section' }, on)).toBeNull();
    expect(trackFor({ route: 'quiz', mode: 'topic' }, on)).toBe('day');
  });
  it('keeps the Quiet car choice separate from the music setting', () => {
    expect(trackFor({ route: 'zen' }, { music: false, quietSound: null })).toBeNull();
    expect(trackFor({ route: 'zen' }, { music: false, quietSound: 'rain' })).toBe('rain');
    expect(trackFor({ route: 'quiet' }, { music: true, quietSound: 'off' })).toBeNull();
    expect(trackFor({ route: '(tabs)' }, { music: true, quietSound: 'off' })).toBe('day');
    expect(quietChoice({ music: true, quietSound: null })).toBe('music');
  });
});
