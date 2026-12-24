import { TOPICS_MAP } from '../src/data/blueprint';
import { BUNDLED_QUESTIONS } from '../src/data/questions';
import { PausedQuiz, parsePaused, restore, slotFor } from '../src/lib/paused';
import { search } from '../src/lib/search';
import { AttemptRecord } from '../src/lib/types';

describe('search', () => {
  it('finds every topic by its own title, near the top', () => {
    for (const t of TOPICS_MAP) expect(search(t.title).slice(0, 3).map((h) => h.id)).toContain(t.id);
  });
  it('finds ports by number and commands by words in any order', () => {
    expect(search('443').some((h) => h.kind === 'port' && h.title === 'HTTPS')).toBe(true);
    expect(search('config running').some((h) => h.title === 'show running-config')).toBe(true);
  });
  it('needs every word to match, and ignores tiny or empty searches', () => {
    expect(search('ospf zebra')).toEqual([]);
    expect(search('a')).toEqual([]);
    expect(search('  ')).toEqual([]);
  });
  it('does not break on symbols', () => {
    expect(() => search('(*[\\')).not.toThrow();
  });
});

describe('paused quizzes', () => {
  const qs = BUNDLED_QUESTIONS.slice(0, 5);
  const attempt = (i: number): AttemptRecord => ({ questionId: qs[i].id, topic: qs[i].topic, correct: i % 2 === 0, response: 0, timeMs: 10 });
  const paused: PausedQuiz = { v: 1, params: { mode: 'exam' }, questionIds: qs.map((q) => q.id), attempts: [attempt(0), attempt(1)], elapsedMs: 5000, savedAt: 1 };

  it('survives being saved and read back', () => {
    expect(parsePaused(JSON.stringify(paused))).toEqual(paused);
  });
  it('ignores missing, broken or empty saves', () => {
    expect(parsePaused(null)).toBeNull();
    expect(parsePaused('{oops')).toBeNull();
    expect(parsePaused('null')).toBeNull();
    expect(parsePaused(JSON.stringify({ ...paused, attempts: [] }))).toBeNull();
  });
  it('continues at the first unanswered question', () => {
    expect(restore(paused, qs)).toEqual({ attempts: paused.attempts, index: 2, done: false });
  });
  it('drops answers to questions that are gone', () => {
    expect(restore(paused, qs.slice(1)).index).toBe(1);
  });
  it('shows the last question when everything was answered', () => {
    const r = restore({ ...paused, attempts: qs.map((_, i) => attempt(i)) }, qs);
    expect([r.index, r.done]).toEqual([4, true]);
  });
  it('keeps exams apart from quick quizzes', () => {
    expect([slotFor('exam'), slotFor('section'), slotFor('mixed'), slotFor('daily')]).toEqual(['exam', 'section', 'quiz', 'quiz']);
  });
});
