import { IosSession } from '../src/lib/ios/cli';
import { tickOff } from '../src/lib/labHelp';

jest.mock('expo-linking', () => ({ openURL: jest.fn() }));
jest.mock('../src/lib/alert', () => ({ showAlert: jest.fn() }));

it('a command listed twice needs running twice', () => {
  const list = ['interface g0/0', 'no shutdown', 'interface g0/1', 'no shutdown'];
  expect(tickOff(list, [])).toEqual([false, false, false, false]);
  expect(tickOff(list, ['interface g0/0', 'no shutdown'])).toEqual([true, true, false, false]);
  expect(tickOff(list, ['interface g0/0', 'no shutdown', 'interface g0/1', 'no shutdown'])).toEqual([true, true, true, true]);
});

it('short forms tick off the full command', () => {
  const s = new IosSession({ kind: 'router', hostname: 'R1' });
  for (const c of ['en', 'sh ip int br', 'conf t', 'int g0/0', 'no shut', 'do sh ip int br']) s.execute(c);
  expect(s.accepted).toEqual(['enable', 'show ip interface brief', 'configure terminal', 'interface g0/0', 'no shutdown', 'do show ip interface brief']);
});

it('a report carries the question and nothing else', () => {
  const { reportUrl } = require('../src/lib/report');
  const url = new URL(reportUrl({ id: 't3-1', question: 'What is 1 & 2?' }));
  expect(url.origin + url.pathname).toBe('https://github.com/KRaaghav/ccna-app/issues/new');
  expect([...url.searchParams.keys()]).toEqual(['title', 'body']);
  expect(url.searchParams.get('body')).toContain('What is 1 & 2?');
});
