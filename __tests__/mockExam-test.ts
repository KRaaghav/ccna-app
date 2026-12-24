import { BUNDLED_QUESTIONS } from '../src/data/questions';
import { SCENARIOS } from '../src/data/questions/scenarios';
import { buildMockExam, drawLevel, examRef, familyOf, FORMS, LEVEL_IDS, onePerFamily, parseExamRef } from '../src/lib/mockExam';
import { seeded } from '../src/lib/random';
import { weightedCounts } from '../src/lib/scoring';
import { Topic } from '../src/lib/types';

const exams = Object.fromEntries(LEVEL_IDS.map((l) => [l, FORMS.map((f) => buildMockExam(BUNDLED_QUESTIONS, f, l))]));
const hardness = (qs: { difficulty: number }[]) => qs.reduce((s, q) => s + q.difficulty, 0) / qs.length;

describe('mock exams A to D', () => {
  for (const l of LEVEL_IDS) {
    it(`${l}: 100 different questions, weighted like the CCNA`, () => {
      for (const e of exams[l]) {
        expect(new Set(e.map((q) => q.id)).size).toBe(100);
        for (const [t, n] of Object.entries(weightedCounts(100))) expect(e.filter((q) => q.topic === (Number(t) as Topic))).toHaveLength(n);
      }
    });
    it(`${l}: two exams share few questions`, () => {
      const worst = Math.max(...FORMS.flatMap((_, i) => FORMS.map((_, j) => (i < j ? exams[l][i].filter((q) => exams[l][j].includes(q)).length : 0))));
      expect(worst).toBeLessThanOrEqual(20);
    });
  }
  it('are the same every time', () => {
    expect(buildMockExam([...BUNDLED_QUESTIONS].reverse(), 'C', 'like').map((q) => q.id)).toEqual(exams.like[2].map((q) => q.id));
  });
  it('get harder level by level, and "harder" is mostly hard questions', () => {
    for (let i = 0; i < 4; i++) {
      expect(hardness(exams.like[i])).toBeGreaterThan(hardness(exams.easier[i]) + 0.2);
      expect(hardness(exams.harder[i])).toBeGreaterThan(hardness(exams.like[i]) + 0.2);
      expect(exams.harder[i].filter((q) => q.difficulty === 3).length).toBeGreaterThanOrEqual(70);
      // Every letter at one level is equally hard.
      for (const l of LEVEL_IDS) expect(Math.abs(hardness(exams[l][i]) - hardness(exams[l][0]))).toBeLessThan(0.02);
    }
  });
  it('refs survive a round trip', () => {
    expect(parseExamRef(examRef('B', 'harder'))).toEqual({ form: 'B', level: 'harder' });
    expect(parseExamRef(null)).toBeNull();
    expect(parseExamRef('3')).toBeNull();
  });
});

describe('scenario questions', () => {
  it('never offer the answer twice, and have 4 choices', () => {
    for (const q of SCENARIOS) expect({ id: q.id, n: new Set(q.options).size }).toEqual({ id: q.id, n: 4 });
  });
  it('a short quiz never has two from the same family', () => {
    const pool = BUNDLED_QUESTIONS.filter((q) => q.topic === 3);
    const quiz = drawLevel(pool, 25, 'harder', seeded(4));
    expect(new Set(quiz.map((q) => familyOf(q.id))).size).toBe(25);
    const thin = onePerFamily(pool, seeded(1));
    expect(new Set(thin.map((q) => familyOf(q.id))).size).toBe(thin.length);
  });
});
