import { LAB_GUIDES } from '../src/data/labGuides';
import { LABS } from '../src/data/labs';
import { IosSession } from '../src/lib/ios/cli';
import { DeviceState } from '../src/lib/ios/types';
import { explainError, LOOK, meaning, wayIn } from '../src/lib/labHelp';

const bad = (l: string) => l.startsWith('%') && !/Creating|LINK|SSH-5|Access VLAN|Generating/.test(l);

describe('show me how', () => {
  for (const lab of LABS) {
    it(`${lab.id}: following the steps finishes the lab, one task at a time`, () => {
      const s = Object.fromEntries(
        lab.devices.map((dev) => {
          const x = new IosSession({ kind: dev.kind, hostname: dev.name, connected: dev.connected });
          dev.setup?.forEach((c) => x.execute(c));
          x.mode = 'user';
          return [dev.name, x];
        }),
      );
      const state = () => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.d])) as Record<string, DeviceState>;
      const guide = LAB_GUIDES[lab.id];
      expect(guide).toHaveLength(lab.tasks.length);
      guide.forEach((g, i) => {
        if (lab.tasks[i].check(state())) return;
        for (const { device, commands } of g.on) for (const c of [...wayIn(s[device].mode, commands), ...commands]) expect({ c, bad: s[device].execute(c).filter(bad) }).toEqual({ c, bad: [] });
        lab.tasks.slice(0, i + 1).forEach((t) => expect({ t: t.text, ok: t.check(state()) }).toEqual({ t: t.text, ok: true }));
      });
    });
  }
  it('every suggested command has a plain meaning', () => {
    const all = [...Object.values(LAB_GUIDES).flatMap((g) => g.flatMap((x) => x.on.flatMap((o) => o.commands))), ...LOOK.router, ...LOOK.switch, 'enable', 'configure terminal'];
    expect(all.filter((c) => !meaning(c))).toEqual([]);
  });
  it('every command to look with works on its device', () => {
    for (const kind of ['router', 'switch'] as const) {
      const s = new IosSession({ kind, hostname: 'X' });
      s.execute('enable');
      for (const c of LOOK[kind]) expect({ c, bad: s.execute(c).filter((l) => l.startsWith('% ')) }).toEqual({ c, bad: [] });
    }
  });
});

describe('tips after a mistake', () => {
  const tip = (before: string[], cmd: string, kind: 'router' | 'switch' = 'switch') => {
    const s = new IosSession({ kind, hostname: 'X' });
    before.forEach((c) => s.execute(c));
    const mode = s.mode;
    return explainError(s, cmd, s.execute(cmd), mode);
  };
  it('says how to get where the command works', () => {
    expect(tip([], 'configure terminal')).toMatch(/Type enable first/);
    expect(tip([], 'vlan 10')).toMatch(/enable, then configure terminal/);
    expect(tip(['enable'], 'vlan 10')).toMatch(/^That changes settings. Type configure terminal/);
    expect(tip(['enable', 'conf t'], 'switchport mode access')).toMatch(/Pick a port first/);
    expect(tip(['enable', 'conf t'], 'show vlan brief')).toMatch(/do show vlan brief/);
  });
  it('helps with typos and half commands, and stays quiet when it worked', () => {
    expect(tip(['enable'], 'shwo vlan')).toMatch(/spelling/);
    expect(tip(['enable'], 'show ip')).toMatch(/only the start/);
    expect(tip([], 'enable')).toBeNull();
  });
});

it('a rejected command is not ticked off', () => {
  const s = new IosSession({ kind: 'switch', hostname: 'SW1' });
  s.execute('vlan 10');
  s.execute('Enable');
  expect(s.accepted).toEqual(['enable']);
});

it('saving starts from wherever you are', () => {
  const save = ['copy running-config startup-config'];
  expect(wayIn('user', save)).toEqual(['enable']);
  expect(wayIn('priv', save)).toEqual([]);
  expect(wayIn('line', save)).toEqual(['end']);
  expect(wayIn('priv', ['vlan 10'])).toEqual(['configure terminal']);
});
