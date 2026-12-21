import { pipAnswer, search, tokenize } from '../src/lib/pip';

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
    expect(pipAnswer('hi').text).toMatch(/Ask me/);
    expect(pipAnswer('thanks!').text).toMatch(/Anytime/);
    const r = pipAnswer('who won the football game yesterday');
    expect(r.unsure).toBe(true);
  });

  it('returns ranked hits', () => {
    const hits = search('spanning tree root bridge');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].score).toBeGreaterThanOrEqual(hits[hits.length - 1].score);
  });
});
