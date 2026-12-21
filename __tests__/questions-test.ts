import { SECTIONS, TOPICS_MAP } from '../src/data/blueprint';
import flashcards from '../src/data/flashcards.json';
import { LABS } from '../src/data/labs';
import { BUNDLED_QUESTIONS as bundled } from '../src/data/questions';
import { parseQuestionFile, validateQuestion } from '../src/lib/questionImport';
import { weightedCounts } from '../src/lib/scoring';
import { compressIPv6, subnetInfo, wildcardFromPrefix } from '../src/lib/subnet';
import { Question, Topic } from '../src/lib/types';

const byId = (id: string) => bundled.find((q) => q.id === id) as Question;
const correctText = (id: string) => {
  const q = byId(id);
  return q.type === 'single' ? q.options[q.answer as number] : (q.answer as string[])[0];
};

describe('question bank', () => {
  it('every bundled question is valid', () => {
    expect(bundled.flatMap(validateQuestion)).toEqual([]);
  });

  it('ids are unique and every question is marked original', () => {
    expect(new Set(bundled.map((q) => q.id)).size).toBe(bundled.length);
    for (const q of bundled) expect(q.source).toBe('original');
  });

  it('every question belongs to a topic in the study map', () => {
    for (const q of bundled) {
      const topic = TOPICS_MAP.find((t) => t.section === q.topic && t.title === q.subtopic);
      expect({ id: q.id, subtopic: q.subtopic, found: !!topic }).toEqual({ id: q.id, subtopic: q.subtopic, found: true });
    }
  });

  it('every topic has at least 5 questions for its quick check', () => {
    for (const t of TOPICS_MAP) {
      const n = bundled.filter((q) => q.topic === t.section && q.subtopic === t.title).length;
      expect({ topic: t.title, enough: n >= 5 }).toEqual({ topic: t.title, enough: true });
    }
  });

  it('each section can fill a 25-question practice exam and its share of the 100-question mock', () => {
    const mock = weightedCounts(100);
    for (const s of SECTIONS) {
      const n = bundled.filter((q) => q.topic === s.id).length;
      expect(n).toBeGreaterThanOrEqual(25);
      expect(n).toBeGreaterThanOrEqual(mock[s.id as Topic]);
    }
  });

  it('single and multi answers never point at duplicate options', () => {
    for (const q of bundled) {
      if (q.type === 'single' || q.type === 'multi') expect(new Set(q.options).size).toBe(q.options.length);
    }
  });

  it('every topic links to a flashcard deck that has cards', () => {
    for (const t of TOPICS_MAP) {
      const n = flashcards.filter((c) => c.deck === t.deck).length;
      expect({ topic: t.title, deck: t.deck, hasCards: n > 0 }).toEqual({ topic: t.title, deck: t.deck, hasCards: true });
    }
  });

  it('labs linked from topics exist', () => {
    const ids = new Set(LABS.map((l) => l.id));
    for (const t of TOPICS_MAP) for (const l of t.labs ?? []) expect(ids.has(l)).toBe(true);
  });
});

// Answers that can be computed are re-derived with the app's tested subnet math.
describe('computed answers are correct', () => {
  it('subnetting questions', () => {
    expect(correctText('t1-021')).toBe(subnetInfo('10.20.30.40', 22).broadcast);
    expect(correctText('t1-007')).toBe(String(subnetInfo('10.0.0.0', 26).hosts));
    expect(subnetInfo('10.0.0.0', 26).hosts).toBeGreaterThanOrEqual(50);
    expect(subnetInfo('10.0.0.0', 27).hosts).toBeLessThan(50);
    expect(correctText('t5-024')).toBe(wildcardFromPrefix(20));
    expect(correctText('t1-047')).toBe(subnetInfo('192.168.5.130', 26).network);
    // t1-046: the right option is inside 172.16.8.0/21 and is neither network nor broadcast
    const s21 = subnetInfo('172.16.8.0', 21);
    expect(s21.broadcast).toBe('172.16.15.255');
    expect(subnetInfo(correctText('t1-046'), 21).network).toBe('172.16.8.0');
    expect([s21.network, s21.broadcast]).not.toContain(correctText('t1-046'));
    // t1-048: the gateway is outside the PC's /25
    expect(subnetInfo('10.1.1.200', 25).network).not.toBe(subnetInfo('10.1.1.1', 25).network);
    // t2-046: displayed priority = configured + VLAN id
    expect(Number(correctText('t2-046')) + 10).toBe(24586);
  });
  it('IPv6 shortening', () => {
    expect(correctText('t1-024')).toBe(compressIPv6('2001:0db8:0000:0000:0000:0000:0a00:0001'));
  });
});

describe('flashcards', () => {
  it('have unique ids and content', () => {
    expect(new Set(flashcards.map((c) => c.id)).size).toBe(flashcards.length);
    for (const c of flashcards) expect(c.front && c.back).toBeTruthy();
  });
});

describe('import', () => {
  it('accepts an array or { questions: [...] }', () => {
    const one = bundled[0];
    expect(parseQuestionFile(JSON.stringify([one])).questions).toHaveLength(1);
    expect(parseQuestionFile(JSON.stringify({ questions: [one] })).questions).toHaveLength(1);
  });

  it('reports useful errors', () => {
    const r = parseQuestionFile(
      JSON.stringify([
        { id: 'a', topic: 9, subtopic: '', type: 'single', question: 'q', options: ['x', 'y'], answer: 5, explanation: '', difficulty: 1 },
        { id: 'b', topic: 1, subtopic: '', type: 'order', question: 'q', options: ['x', 'y'], answer: [0, 0], explanation: '', difficulty: 1 },
      ]),
    );
    expect(r.questions).toHaveLength(0);
    expect(r.errors.join('\n')).toMatch(/a: "topic"/);
    expect(r.errors.join('\n')).toMatch(/b: "answer" must list every option/);
    expect(parseQuestionFile('{nope').errors[0]).toMatch(/Not valid JSON/);
  });

  it('rejects duplicate ids within a file', () => {
    const one = bundled[0];
    expect(parseQuestionFile(JSON.stringify([one, one])).errors[0]).toMatch(/duplicate/);
  });
});
