import { LABS } from '../src/data/labs';
import { IosSession } from '../src/lib/ios/cli';
import { DeviceState } from '../src/lib/ios/types';

// A working solution for every lab, typed the way a student might (abbreviations included).
const SOLUTIONS: Record<string, Record<string, string[]>> = {
  'first-setup': {
    SW1: ['en', 'conf t', 'host SW1', 'enable secret x1', 'line con 0', 'pass x2', 'login', 'service pass', 'banner motd $No entry$', 'int vlan 1', 'ip add 192.168.1.2 255.255.255.0', 'no shut', 'ip default-g 192.168.1.1', 'end', 'copy run start'],
  },
  'spanning-tree': {
    SW1: ['en', 'conf t', 'span mode rapid', 'span vlan 10 prio 4096', 'span vlan 20 root pri', 'end'],
    SW2: ['en', 'conf t', 'span mode rapid', 'int range f0/1 - 2', 'span portf', 'span bpdug en', 'end'],
  },
  ipv6: {
    R1: ['en', 'conf t', 'ipv6 uni', 'int g0/1', 'ipv6 add 2001:0DB8:1:1:0:0:0:1/64', 'no shut', 'int g0/0', 'ipv6 address 2001:db8:1:12::1/64', 'no shut', 'exit', 'ipv6 route 2001:db8:1:2:0::/64 2001:db8:1:12:0::2', 'end'],
  },
  'ntp-syslog': { R1: ['en', 'conf t', 'ntp ser 192.168.1.20', 'logging ho 192.168.1.30', 'logg trap 4', 'end', 'wr'] },
  'vlans-trunk': {
    SW1: ['en', 'conf t', 'vlan 10', 'name SALES', 'vlan 20', 'name ENG', 'vlan 99', 'name NATIVE', 'exit',
      'int range f0/1 - 2', 'sw mode acc', 'sw acc vlan 10', 'int range f0/3-4', 'switchport mode access', 'switchport access vlan 20',
      'int g0/1', 'switchport mode trunk', 'switchport trunk native vlan 99', 'switchport trunk allowed vlan 10,20,99', 'end'],
  },
  'router-on-a-stick': {
    R1: ['en', 'conf t', 'int g0/0', 'no shut', 'int g0/0.10', 'encapsulation dot1q 10', 'ip add 192.168.10.1 255.255.255.0',
      'int g0/0.20', 'encap dot1Q 20', 'ip address 192.168.20.1 255.255.255.0', 'end'],
  },
  'static-routes': {
    R1: ['en', 'conf t', 'int g0/1', 'ip address 192.168.1.1 255.255.255.0', 'no shut', 'int g0/0', 'ip address 10.0.12.1 255.255.255.252', 'no shut',
      'int g0/2', 'ip address 10.0.13.1 255.255.255.252', 'no shut', 'exit',
      'ip route 192.168.2.0 255.255.255.0 10.0.12.2', 'ip route 192.168.2.0 255.255.255.0 10.0.13.2 5', 'end'],
  },
  ospf: {
    R1: ['en', 'conf t', 'int g0/0', 'ip address 10.0.12.1 255.255.255.252', 'no shut', 'int g0/1', 'ip address 192.168.1.1 255.255.255.0', 'no shut',
      'router ospf 1', 'router-id 1.1.1.1', 'network 10.0.12.0 0.0.0.3 area 0', 'network 192.168.1.0 0.0.0.255 area 0', 'passive-interface g0/1', 'end'],
    R2: ['en', 'conf t', 'int g0/0', 'ip address 10.0.12.2 255.255.255.252', 'no shut', 'ip ospf 1 area 0', 'int g0/1', 'ip address 192.168.2.1 255.255.255.0', 'no shut',
      'ip ospf 1 area 0', 'router ospf 1', 'router-id 2.2.2.2', 'passive-interface gig 0/1', 'end'],
  },
  'acl-standard': {
    R1: ['conf t', 'access-list 10 deny host 192.168.1.50', 'access-list 10 permit any', 'int g0/1', 'ip access-group 10 out', 'end'],
  },
  'acl-extended': {
    R1: ['conf t', 'ip access-list extended NO-HTTP', 'deny tcp 192.168.1.0 0.0.0.255 host 192.168.2.10 eq 80', 'permit ip any any', 'exit',
      'int g0/0', 'ip access-group NO-HTTP in', 'end'],
  },
  'nat-pat': {
    R1: ['conf t', 'int g0/0', 'ip nat inside', 'int g0/1', 'ip nat outside', 'exit', 'access-list 1 permit 192.168.1.0 0.0.0.255',
      'ip nat inside source list 1 interface g0/1 overload', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'end'],
  },
  dhcp: {
    R1: ['conf t', 'ip dhcp excluded-address 192.168.1.1 192.168.1.10', 'ip dhcp pool LAN', 'network 192.168.1.0 255.255.255.0',
      'default-router 192.168.1.1', 'dns-server 8.8.8.8', 'end'],
  },
  'port-security': {
    SW1: ['en', 'conf t', 'int range f0/1 - 4', 'switchport mode access', 'switchport access vlan 10', 'switchport port-security',
      'switchport port-security maximum 2', 'switchport port-security mac-address sticky', 'switchport port-security violation restrict',
      'int f0/24', 'shutdown', 'end'],
  },
  ssh: {
    R1: ['en', 'conf t', 'hostname R1', 'ip domain-name lab.local', 'crypto key generate rsa modulus 2048', 'ip ssh version 2',
      'username admin secret Str0ng!', 'enable secret Sup3r!', 'line vty 0 4', 'login local', 'transport input ssh', 'end'],
  },
  etherchannel: {
    SW1: ['en', 'conf t', 'int range g0/1 - 2', 'channel-group 1 mode active', 'int po1', 'switchport mode trunk', 'end'],
    SW2: ['en', 'conf t', 'int range g0/1 - 2', 'channel-group 1 mode passive', 'interface port-channel 1', 'switchport mode trunk', 'end'],
  },
};

function bootLab(labId: string): Record<string, IosSession> {
  const lab = LABS.find((l) => l.id === labId)!;
  const sessions: Record<string, IosSession> = {};
  for (const dev of lab.devices) {
    const s = new IosSession({ kind: dev.kind, hostname: dev.name, connected: dev.connected });
    for (const cmd of dev.setup ?? []) s.execute(cmd);
    sessions[dev.name] = s;
  }
  return sessions;
}

const states = (s: Record<string, IosSession>) =>
  Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.d])) as Record<string, DeviceState>;

describe('guided labs', () => {
  it('every lab has a solution in this test', () => {
    expect(LABS.map((l) => l.id).sort()).toEqual(Object.keys(SOLUTIONS).sort());
  });

  for (const lab of LABS) {
    it(`${lab.id}: starts incomplete`, () => {
      const d = states(bootLab(lab.id));
      expect(lab.tasks.every((t) => t.check(d))).toBe(false);
    });

    it(`${lab.id}: solution passes every check without errors`, () => {
      const sessions = bootLab(lab.id);
      for (const [dev, cmds] of Object.entries(SOLUTIONS[lab.id])) {
        for (const cmd of cmds) {
          const out = sessions[dev].execute(cmd);
          const errors = out.filter((l) => l.startsWith('%') && !/Creating|LINK|SSH-5|Access VLAN|Generating/.test(l));
          expect({ cmd, errors }).toEqual({ cmd, errors: [] });
        }
      }
      const d = states(sessions);
      for (const t of lab.tasks) expect({ task: t.text, ok: t.check(d) }).toEqual({ task: t.text, ok: true });
    });
  }

  it('wrong ACL order fails the standard ACL lab', () => {
    const s = bootLab('acl-standard');
    ['conf t', 'access-list 10 permit any', 'access-list 10 deny host 192.168.1.50', 'int g0/1', 'ip access-group 10 out'].forEach((c) => s.R1.execute(c));
    const lab = LABS.find((l) => l.id === 'acl-standard')!;
    expect(lab.tasks[1].check(states(s))).toBe(false);
  });

  it('passive/passive EtherChannel fails', () => {
    const s = bootLab('etherchannel');
    for (const name of ['SW1', 'SW2']) ['en', 'conf t', 'int range g0/1 - 2', 'channel-group 1 mode passive'].forEach((c) => s[name].execute(c));
    const lab = LABS.find((l) => l.id === 'etherchannel')!;
    expect(lab.tasks[2].check(states(s))).toBe(false);
  });
});
