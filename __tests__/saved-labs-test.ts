import { LABS } from '../src/data/labs';
import { TICKETS } from '../src/data/tickets';
import { SCENARIOS } from '../src/data/questions/scenarios';
import { runningConfig } from '../src/lib/ios/show';
import { bootLab, packBench, unpackBench } from '../src/lib/savedLabs';
import { ipToInt, subnetInfo } from '../src/lib/subnet';

test('every lab and ticket comes back exactly as it was left', () => {
  for (const lab of [...LABS, ...TICKETS]) {
    const sessions = bootLab(lab.id);
    const first = Object.keys(sessions)[0];
    for (const [name, s] of Object.entries(sessions)) ['enable', 'conf t', `hostname ${name}X`, 'interface g0/1', 'shutdown', 'nonsense', 'description test'].forEach((c) => s.execute(c));
    const back = unpackBench(lab.id, packBench({ sessions, lines: { [first]: [{ text: 'hi', kind: 'output' }] }, active: first, stepFrom: { [first]: 2 }, hintsShown: 1 }))!;
    for (const name of Object.keys(sessions)) {
      expect(back.sessions[name].prompt()).toBe(sessions[name].prompt());
      expect(back.sessions[name].accepted).toEqual(sessions[name].accepted);
      expect(back.sessions[name].history).toEqual(sessions[name].history);
      expect(runningConfig(back.sessions[name].d)).toEqual(runningConfig(sessions[name].d));
    }
    expect(back).toMatchObject({ active: first, stepFrom: { [first]: 2 }, hintsShown: 1 });
  }
});

test('missing or damaged saves start the lab fresh', () => {
  for (const bad of [null, '', '{', '{}', '{"active":"nobody","typed":{}}']) expect(unpackBench(LABS[0].id, bad)).toBeNull();
});

test('overlap questions use an address a router would accept', () => {
  for (const q of SCENARIOS.filter((x) => x.id.startsWith('g-overlap'))) {
    const ip = /ip address (\S+)/.exec(q.question)![1];
    const s = subnetInfo(ip, 28);
    expect(ipToInt(ip)).toBeGreaterThan(ipToInt(s.network));
    expect(ipToInt(ip)).toBeLessThan(ipToInt(s.broadcast));
  }
});

test('EUI-64 answers follow their own explanation: no leading zeros', () => {
  for (const q of SCENARIOS.filter((x) => x.id.startsWith('g-eui'))) for (const o of q.options) expect(o).not.toMatch(/:0[0-9A-F]/);
});
