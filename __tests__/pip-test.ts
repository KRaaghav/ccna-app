import { correctWord, newPipMemory, pipAnswer, search, tokenize, typoDistance, understand } from '../src/lib/pip';
import { seeded } from '../src/lib/random';

describe('Pip offline answers', () => {
  it('tokenizes without losing networking terms', () => {
    expect(tokenize('What is 802.1Q tagging?')).toEqual(['802.1q', 'tagging']);
    expect(tokenize('VLANs and trunks')).toEqual(['vlan', 'trunk']);
  });

  it('finds the right topic for common questions', () => {
    expect(pipAnswer('How is the OSPF DR elected?').topicId).toBe('3-ospf');
    expect(pipAnswer('what is a native vlan on a trunk').topicId).toBe('2-trunking');
    expect(pipAnswer('how does PAT overload work').topicId).toBe('4-nat');
    expect(pipAnswer('standard vs extended acl placement').topicId).toBe('5-acls');
  });

  it('answers port questions with the port', () => {
    expect(pipAnswer('what port does ssh use').text).toMatch(/22/);
    expect(pipAnswer('tftp port').text).toMatch(/69/);
  });

  it('handles greetings, thanks and unknown questions', () => {
    expect(pipAnswer('hi').chips).toContain('Quiz me');
    expect(pipAnswer('thanks!').mood).toBe('cheer');
    const r = pipAnswer('who won the football game yesterday');
    expect(r.unsure).toBe(true);
  });

  it('returns ranked hits', () => {
    const hits = search('spanning tree root bridge');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].score).toBeGreaterThanOrEqual(hits[hits.length - 1].score);
  });
});

describe('Pip and spelling', () => {
  it('counts a swap of two letters as one typo', () => {
    expect(typoDistance('opsf', 'ospf')).toBe(1);
    expect(typoDistance('vlna', 'vlan')).toBe(1);
    expect(typoDistance('router', 'router')).toBe(0);
  });

  it('fixes common typos to known words', () => {
    expect(understand('opsf neigbor adjacensy vlna trunkng').words).toEqual(['ospf', 'neighbor', 'adjacency', 'vlan', 'trunking']);
    expect(correctWord('etherchanel')).toBe('etherchannel');
    expect(correctWord('spaning')).toBe('spanning');
  });

  it('leaves real words and numbers alone', () => {
    expect(correctWord('ospf')).toBeNull();
    expect(correctWord('192')).toBeNull();
  });

  it('answers misspelled questions', () => {
    expect(pipAnswer('how does opsf elect the dr').topicId).toBe('3-ospf');
    expect(pipAnswer('wats a vlna').topicId).toBe('2-vlans');
    expect(pipAnswer('what port dose ssh use').text).toMatch(/22/);
    expect(pipAnswer('spaning tree root brige').topicId).toBe('2-stp');
    expect(pipAnswer('nat overlod').text).toMatch(/overload/i);
  });

  it('mentions a typo fix gently', () => {
    expect(pipAnswer('wats a vlna').text).toMatch(/“vlan”/);
  });
});

describe('Pip conversation', () => {
  it('follows up with more, then simpler', () => {
    const mem = newPipMemory();
    const first = pipAnswer('what is a vlan', mem);
    const more = pipAnswer('more', mem);
    expect(more.topicId).toBe(first.topicId);
    expect(more.text).not.toBe(first.text);
    expect(pipAnswer('simpler', mem).topicId).toBe(first.topicId);
  });

  it('runs a quiz and grades a letter answer', () => {
    const mem = newPipMemory();
    pipAnswer('what is a vlan', mem);
    const q = pipAnswer('quiz me on this', mem);
    expect(q.chips).toEqual(expect.arrayContaining(['A', 'B']));
    expect(mem.quiz).toBeDefined();
    const graded = pipAnswer('a', mem);
    expect(mem.quiz).toBeUndefined();
    expect(graded.text.length).toBeGreaterThan(20);
    expect(graded.chips).toContain('Another one!');
  });

  it('compares two things side by side', () => {
    const r = pipAnswer('tcp vs udp');
    expect(r.text).toMatch(/TCP:/);
    expect(r.text).toMatch(/UDP:/);
  });

  it('is kind when a student is stressed', () => {
    const r = pipAnswer('im so stressed about this exam');
    expect(r.mood).toBe('calm');
    expect(r.action?.route).toBe('/lanterns');
  });

  it('does not repeat the same phrase back to back', () => {
    const mem = newPipMemory();
    const rng = seeded(7);
    const a = pipAnswer('tell me a joke', mem, rng).text;
    const b = pipAnswer('another joke', mem, rng).text;
    const c = pipAnswer('another joke', mem, rng).text;
    expect(new Set([a, b, c]).size).toBe(3);
  });
});
