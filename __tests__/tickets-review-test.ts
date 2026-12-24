import { TOPICS_MAP } from '../src/data/blueprint';
import { BUNDLED_QUESTIONS } from '../src/data/questions';
import { benchById, TICKETS } from '../src/data/tickets';
import { IosSession } from '../src/lib/ios/cli';
import { DeviceState } from '../src/lib/ios/types';
import { nodeFor } from '../src/lib/labView';
import { seeded } from '../src/lib/random';
import { buildSmartReview, dueReviews, PastAnswer, SMART, topicStrengths, topicsToStudy } from '../src/lib/review';
import { DAY_MS } from '../src/lib/srs';
import { termBlocks } from '../src/lib/termBlocks';

const noise = (l: string) => l.startsWith('%') && !/Creating|LINK|Access VLAN/.test(l);

const FIXES: Record<string, Record<string, string[]>> = {
  'fix-printer': { SW1: ['en', 'conf t', 'int f0/3', 'sw acc vlan 20', 'end'] },
  'fix-gateway': { R1: ['en', 'conf t', 'no ip route 0.0.0.0 0.0.0.0 198.51.100.3', 'ip route 0.0.0.0 0.0.0.0 198.51.100.1', 'end'] },
  'fix-phones': { SW1: ['en', 'conf t', 'int g0/1', 'switchport trunk allowed vlan add 30', 'end'] },
  'fix-dhcp': { R1: ['en', 'conf t', 'ip dhcp pool LIBRARY', 'default-router 172.18.5.1', 'end'] },
  'fix-link': { R2: ['en', 'conf t', 'int g0/0', 'ip address 10.9.0.2 255.255.255.252', 'end'] },
  'fix-ospf': { R2: ['en', 'conf t', 'router ospf 1', 'no passive-interface g0/0', 'end'] },
  'fix-acl': { R1: ['en', 'conf t', 'ip access-list extended NO-TELNET', 'permit ip any any', 'end'] },
  'fix-nat': { R1: ['en', 'conf t', 'int g0/1', 'ip nat inside', 'exit', 'access-list 7 permit 192.168.72.0 0.0.0.255', 'end'] },
  'fix-native': { SW2: ['en', 'conf t', 'int g0/1', 'switchport trunk native vlan 99', 'end'] },
  'fix-bundle': { SW1: ['en', 'conf t', 'int range g0/1 - 2', 'channel-group 1 mode active', 'end'] },
};

function boot(id: string) {
  const setupErrors: string[] = [];
  const sessions = Object.fromEntries(
    benchById(id)!.devices.map((dev) => {
      const s = new IosSession({ kind: dev.kind, hostname: dev.name, connected: dev.connected });
      for (const c of dev.setup ?? []) setupErrors.push(...s.execute(c).filter(noise).map((e) => `${c}: ${e}`));
      s.mode = 'user'; // like the app: you start at the ">" prompt
      return [dev.name, s];
    }),
  );
  return { sessions, setupErrors };
}
const states = (s: Record<string, IosSession>) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.d])) as Record<string, DeviceState>;

describe('repair tickets', () => {
  it('each has a tested fix', () => expect(TICKETS.map((t) => t.id).sort()).toEqual(Object.keys(FIXES).sort()));
  for (const t of TICKETS) {
    it(`${t.id}: starts broken, and the main complaint is what fails`, () => {
      const { sessions, setupErrors } = boot(t.id);
      expect(setupErrors).toEqual([]);
      expect(t.tasks[0].check(states(sessions))).toBe(false);
    });
    it(`${t.id}: the fix works`, () => {
      const { sessions } = boot(t.id);
      for (const [dev, cmds] of Object.entries(FIXES[t.id])) for (const c of cmds) expect({ c, e: sessions[dev].execute(c).filter(noise) }).toEqual({ c, e: [] });
      const d = states(sessions);
      for (const x of t.tasks) expect({ x: x.text, ok: x.check(d) }).toEqual({ x: x.text, ok: true });
    });
    it(`${t.id}: every device is on the diagram`, () => {
      for (const d of t.devices) expect(nodeFor(t.topology, d.name)?.kind).toBe(d.kind);
    });
  }
  it('replacing the VLAN list or removing the ACL does not count as a fix', () => {
    const a = boot('fix-phones').sessions;
    ['en', 'conf t', 'int g0/1', 'switchport trunk allowed vlan 30'].forEach((c) => a.SW1.execute(c));
    expect(benchById('fix-phones')!.tasks.every((t) => t.check(states(a)))).toBe(false);
    const b = boot('fix-acl').sessions;
    ['en', 'conf t', 'int g0/0', 'no ip access-group NO-TELNET in'].forEach((c) => b.R1.execute(c));
    expect(benchById('fix-acl')!.tasks.every((t) => t.check(states(b)))).toBe(false);
  });
});

describe('terminal output', () => {
  const line = (text: string, kind: 'input' | 'output' = 'output') => ({ text, kind });
  it('keeps wide tables whole and lets sentences wrap', () => {
    const s = boot('fix-phones').sessions.SW1;
    s.execute('enable');
    const table = s.execute('show interfaces trunk').map((t) => line(t));
    const prose = line('Connected to SW1. Type "enable" to begin configuring it.');
    const blocks = termBlocks([prose, line('SW1#show interfaces trunk', 'input'), ...table]);
    expect(blocks.map((b) => b.wide)).toEqual([false, false, true]);
    expect(blocks[2].lines).toHaveLength(table.length);
  });
});

describe('smart review', () => {
  const now = 100 * DAY_MS;
  const ans = (questionId: string, correct: boolean, daysAgo: number): PastAnswer => ({ questionId, correct, at: now - daysAgo * DAY_MS });

  it('brings a miss back the next day, not the same day', () => {
    expect(dueReviews([ans('a', false, 0.5)], now)).toEqual([]);
    expect(dueReviews([ans('a', false, 1)], now)).toEqual(['a']);
  });
  it('waits longer after each right answer, then lets it go', () => {
    expect(dueReviews([ans('a', false, 9), ans('a', true, 2)], now)).toEqual([]);
    expect(dueReviews([ans('a', false, 9), ans('a', true, 3)], now)).toEqual(['a']);
    expect(dueReviews([ans('a', false, 90), ans('a', true, 80), ans('a', true, 75), ans('a', true, 60), ans('a', true, 40)], now)).toEqual([]);
  });
  it('starts over after another miss, and never reviews what you always got right', () => {
    expect(dueReviews([ans('a', false, 9), ans('a', true, 6), ans('a', false, 2), ans('b', true, 50)], now)).toEqual(['a']);
  });
  it('covers every topic and needs a few answers before calling one strong', () => {
    const t = TOPICS_MAP[0];
    const s = topicStrengths([{ topic: t.section, subtopic: t.title, correct: true }]);
    expect(s).toHaveLength(TOPICS_MAP.length);
    expect(s[0].strength).toBeCloseTo(0.2);
    expect(s[1].strength).toBeNull();
  });
  it('ranks a mastered topic last', () => {
    const t = TOPICS_MAP[3];
    const s = topicStrengths(Array.from({ length: 10 }, () => ({ topic: t.section, subtopic: t.title, correct: true })));
    expect(topicsToStudy(s).at(-1)).toBe(t.id);
  });
  it('builds a full session: due questions first, no repeats, unseen before seen', () => {
    const due = BUNDLED_QUESTIONS.slice(0, 20).map((q) => q.id);
    const quiz = buildSmartReview(BUNDLED_QUESTIONS, due, topicStrengths([]), new Set(due), seeded(5));
    expect(quiz).toHaveLength(SMART.size);
    expect(new Set(quiz.map((q) => q.id)).size).toBe(SMART.size);
    expect(quiz.slice(0, SMART.maxReviews).every((q) => due.includes(q.id))).toBe(true);
    expect(quiz.slice(SMART.maxReviews).some((q) => due.includes(q.id))).toBe(false);
  });
  it('still fills a session when nothing is due', () => {
    expect(buildSmartReview(BUNDLED_QUESTIONS, [], topicStrengths([]), new Set(), seeded(2))).toHaveLength(SMART.size);
  });
});
