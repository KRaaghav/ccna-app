import flashcards from '../src/data/flashcards.json';
import bundled from '../src/data/questions.json';
import { parseQuestionFile, validateQuestion } from '../src/lib/questionImport';

describe('bundled data', () => {
  it('every bundled question is valid', () => {
    const errors = (bundled as any[]).flatMap(validateQuestion);
    expect(errors).toEqual([]);
  });

  it('has 10 questions per topic and unique ids', () => {
    for (let t = 1; t <= 6; t++) {
      expect((bundled as any[]).filter((q) => q.topic === t).length).toBeGreaterThanOrEqual(10);
    }
    expect(new Set((bundled as any[]).map((q) => q.id)).size).toBe(bundled.length);
  });

  it('flashcards have unique ids and content', () => {
    expect(new Set(flashcards.map((c) => c.id)).size).toBe(flashcards.length);
    flashcards.forEach((c) => {
      expect(c.front.length).toBeGreaterThan(0);
      expect(c.back.length).toBeGreaterThan(0);
    });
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
    expect(r.errors.join('\n')).toMatch(/a: "answer"/);
    expect(r.errors.join('\n')).toMatch(/b: "answer" must list every option/);
    expect(parseQuestionFile('{nope').errors[0]).toMatch(/Not valid JSON/);
  });

  it('rejects duplicate ids within a file', () => {
    const one = bundled[0];
    expect(parseQuestionFile(JSON.stringify([one, one])).errors[0]).toMatch(/duplicate/);
  });
});
