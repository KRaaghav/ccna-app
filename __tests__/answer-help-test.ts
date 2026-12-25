import { fillNote, goThrough, keyFact, optionNote } from '../src/lib/answerHelp';
import { BUNDLED_QUESTIONS } from '../src/data/questions';
import { CHOICE_NOTES, SCENARIOS } from '../src/data/questions/scenarios';
import { MEANS } from '../src/data/glossary';
import { Question } from '../src/lib/types';

const base = { id: 't', topic: 1, subtopic: 'x', explanation: '', difficulty: 1, source: 'original' } as const;

describe('notes on wrong choices', () => {
  it('has a clean note for every wrong choice in the scenarios', () => {
    for (const q of SCENARIOS) {
      const right = [q.answer].flat().map((i) => q.options[i as number]);
      for (const o of q.options) {
        const note = CHOICE_NOTES[q.id][o];
        if (right.includes(o)) expect(note).toBeUndefined();
        else {
          expect(`${q.id} ${note}`).toMatch(/[.]$/);
          expect(note).not.toMatch(/undefined|NaN|null/);
        }
      }
    }
  });
  it('explains terms, ports and distances', () => {
    const q = (question: string, options: string[]): Question => ({ ...base, type: 'single', question, options, answer: 0 });
    expect(optionNote(q('Which protocol?', ['x', 'VRRP']), 'VRRP')).toMatch(/open standard/);
    expect(optionNote(q('Which TCP port does SSH use?', ['22', '23']), '23')).toBe('TCP 23 is Telnet.');
    expect(optionNote(q('Which UDP port does DHCP use?', ['67', '53']), '53')).toBe('UDP 53 is DNS.');
    expect(optionNote(q('What is the administrative distance of OSPF?', ['110', '90']), '90')).toBe('90 is the distance for EIGRP (internal).');
    expect(optionNote(q('How many hosts?', ['2', '90']), '90')).toBeNull();
    expect(optionNote(q('Which command?', ['x', '"show vlan brief"']), '"show vlan brief"')).toMatch(/VLANs/);
  });
  it('never uses a term to explain itself', () => {
    for (const [k, v] of Object.entries(MEANS)) expect(v.toLowerCase()).not.toBe(`${k.toLowerCase()}.`);
  });
});

describe('going through an answer', () => {
  it('marks picks, wrong picks and missed ones', () => {
    const q: Question = { ...base, type: 'multi', question: 'Which TWO?', options: ['a1', 'b1', 'c1', 'd1'], answer: [0, 1] };
    const parts = goThrough(q, [0, 2]);
    expect(parts.map((p) => [p.text, p.ok, !!p.missed])).toEqual([['a1', true, false], ['c1', false, false], ['b1', false, true]]);
    expect(goThrough(q, [])).toEqual([]);
    expect(goThrough(q, null)).toEqual([]);
  });
  it('says which step each item belongs to', () => {
    const q: Question = { ...base, type: 'order', question: '', options: ['a1', 'b1', 'c1'], answer: [2, 0, 1] };
    expect(goThrough(q, [2, 1, 0]).map((p) => p.note)).toEqual([undefined, 'This is step 3.', 'This is step 2.']);
  });
  it('shows what a pair should have been', () => {
    const q: Question = { ...base, type: 'match', question: '', options: ['a1', 'b1'], matchTargets: ['x1', 'y1'], answer: [1, 0] };
    expect(goThrough(q, [0, 1])[0].note).toBe('You matched it with “x1”. It goes with “y1”.');
    expect(goThrough(q, [1, 0])[0].text).toBe('a1 → y1');
  });
  it('works for every question in the bank, whatever was answered', () => {
    for (const q of BUNDLED_QUESTIONS) {
      const n = q.options.length;
      const r = q.type === 'fill' ? ['wrong'] : q.type === 'single' ? ((q.answer as number) + 1) % n : q.type === 'multi' ? [n - 1] : q.options.map((_, i) => n - 1 - i);
      const parts = goThrough(q, r);
      expect(parts.length).toBeGreaterThan(0);
      expect(JSON.stringify(parts)).not.toMatch(/undefined|NaN/);
      keyFact(q);
    }
  });
});

describe('typed answers', () => {
  it('names the likely slip', () => {
    expect(fillNote('0.0.0.63', ['255.255.255.192'])).toMatch(/wildcard mask/);
    expect(fillNote('255.255.255.192', ['0.0.0.63'])).toMatch(/subnet mask\. The question asks for the wildcard/);
    expect(fillNote('10.1.4.0', ['10.1.8.0'])).toBe('The first 2 numbers are right. Look at number 3 again.');
    expect(fillNote('10.1.8.0/22', ['10.1.8.0'])).toMatch(/Leave out the slash/);
    expect(fillNote('64', ['62'])).toMatch(/Take away 2/);
    expect(fillNote('show ip', ['show ip route'])).toBe('Right so far, but it needs more after “ip”.');
    expect(fillNote('show ip interface', ['show ip route'])).toBe('Right up to “show ip”.');
    expect(fillNote('banana', ['trunk'])).toBeNull();
  });
});
