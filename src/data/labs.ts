// Guided labs. Each lab lists the devices you configure, a topology diagram,
// tasks with auto-checks (run against the simulated device state), and hints.
// All scenarios and addressing are original.

import {
  accessPort,
  aclType,
  aclVerdict,
  allowedVlansAre,
  hasRoute,
  iface,
  ifaceReady,
  ospfOn,
  ospfPassive,
  ospfRid,
  trunkPort,
  vlanNamed,
} from '../lib/ios/checks';
import { endpointMatches } from '../lib/ios/acl';
import { bridgePriority, isUp } from '../lib/ios/device';
import { runningConfig } from '../lib/ios/show';
import { DeviceKind, DeviceState } from '../lib/ios/types';

export type NodeKind = 'router' | 'switch' | 'pc' | 'server' | 'cloud';

export interface LabTask {
  text: string;
  /** Receives every lab device by name. */
  check: (dev: Record<string, DeviceState>) => boolean;
}

export interface Lab {
  id: string;
  title: string;
  icon: string;
  difficulty: 1 | 2 | 3;
  summary: string;
  scenario: string;
  devices: { name: string; kind: DeviceKind; connected: string[]; setup?: string[] }[];
  topology: {
    nodes: { id: string; label: string; kind: NodeKind; x: number; y: number; note?: string }[];
    links: { a: string; b: string; label?: string }[];
  };
  tasks: LabTask[];
  hints: string[];
}

const fa = (n: number) => `FastEthernet0/${n}`;
const gi = (n: string) => `GigabitEthernet${n}`;

export const LABS: Lab[] = [
  {
    id: 'first-setup',
    title: 'Set up a new switch',
    icon: '',
    difficulty: 1,
    summary: 'Name it, lock it, give it an address and save.',
    scenario:
      'A new switch has come out of its box with no settings. Name it SW1, put passwords on it, and give it the address 192.168.1.2 so you can manage it over the network. Its gateway is 192.168.1.1. Save your work at the end.',
    devices: [{ name: 'SW1', kind: 'switch', connected: [fa(1), gi('0/1')], setup: ['enable', 'configure terminal', 'hostname Switch', 'end'] }],
    topology: {
      nodes: [
        { id: 'pc', label: 'Your PC', kind: 'pc', x: 14, y: 50 },
        { id: 'SW1', label: 'SW1', kind: 'switch', x: 50, y: 50, note: '192.168.1.2' },
        { id: 'gw', label: 'Gateway', kind: 'router', x: 86, y: 50, note: '192.168.1.1' },
      ],
      links: [
        { a: 'gw', b: 'SW1', label: 'Gi0/1' },
        { a: 'SW1', b: 'pc', label: 'Console' },
      ],
    },
    tasks: [
      { text: 'Name the switch SW1', check: (d) => d.SW1.hostname === 'SW1' },
      { text: 'Set an enable secret (any password)', check: (d) => !!d.SW1.enableSecret },
      { text: 'Ask for a password on the console line', check: (d) => (d.SW1.lines.con.login === 'line' && !!d.SW1.lines.con.password) || (d.SW1.lines.con.login === 'local' && Object.keys(d.SW1.users).length > 0) },
      { text: 'Hide the passwords in the configuration', check: (d) => d.SW1.servicePasswordEncryption },
      { text: 'Add a warning message for anyone who connects', check: (d) => !!d.SW1.bannerMotd },
      { text: 'Give VLAN 1 the address 192.168.1.2/24 and turn it on', check: (d) => ifaceReady(d.SW1, 'Vlan1', '192.168.1.2', 24) },
      { text: 'Set the default gateway to 192.168.1.1', check: (d) => d.SW1.defaultGateway === '192.168.1.1' },
      { text: 'Save, so a restart doesn’t erase everything', check: (d) => isSaved(d.SW1) },
    ],
    hints: [
      'These are global settings: "hostname SW1", "enable secret PASSWORD", "service password-encryption", "banner motd #Staff only#".',
      '"line console 0", then "password PASSWORD" and "login".',
      'A switch keeps its own address on a VLAN: "interface vlan 1", "ip address 192.168.1.2 255.255.255.0", "no shutdown".',
      '"ip default-gateway 192.168.1.1". Then "end" and "copy running-config startup-config".',
    ],
  },
  {
    id: 'vlans-trunk',
    title: 'VLANs and trunking',
    icon: '🔀',
    difficulty: 1,
    summary: 'Split a switch into two VLANs and trunk them upstream.',
    scenario:
      'A small office has Sales PCs on Fa0/1–2 and Engineering PCs on Fa0/3–4. Put each team in its own VLAN, and make Gi0/1 a trunk to the core switch using native VLAN 99.',
    devices: [{ name: 'SW1', kind: 'switch', connected: [fa(1), fa(2), fa(3), fa(4), gi('0/1')] }],
    topology: {
      nodes: [
        { id: 'core', label: 'Core', kind: 'switch', x: 50, y: 12 },
        { id: 'SW1', label: 'SW1', kind: 'switch', x: 50, y: 50 },
        { id: 'pc1', label: 'Sales', kind: 'pc', x: 15, y: 88, note: 'Fa0/1-2' },
        { id: 'pc2', label: 'Eng', kind: 'pc', x: 85, y: 88, note: 'Fa0/3-4' },
      ],
      links: [
        { a: 'core', b: 'SW1', label: 'Gi0/1 trunk' },
        { a: 'SW1', b: 'pc1' },
        { a: 'SW1', b: 'pc2' },
      ],
    },
    tasks: [
      { text: 'Create VLAN 10 named SALES', check: (d) => vlanNamed(d.SW1, 10, 'SALES') },
      { text: 'Create VLAN 20 named ENG', check: (d) => vlanNamed(d.SW1, 20, 'ENG') },
      { text: 'Create VLAN 99 named NATIVE', check: (d) => vlanNamed(d.SW1, 99, 'NATIVE') },
      { text: 'Make Fa0/1 and Fa0/2 access ports in VLAN 10', check: (d) => accessPort(d.SW1, fa(1), 10) && accessPort(d.SW1, fa(2), 10) },
      { text: 'Make Fa0/3 and Fa0/4 access ports in VLAN 20', check: (d) => accessPort(d.SW1, fa(3), 20) && accessPort(d.SW1, fa(4), 20) },
      { text: 'Make Gi0/1 a trunk with native VLAN 99', check: (d) => trunkPort(d.SW1, gi('0/1')) && iface(d.SW1, gi('0/1'))?.nativeVlan === 99 },
      { text: 'Allow only VLANs 10, 20 and 99 on Gi0/1', check: (d) => allowedVlansAre(d.SW1, gi('0/1'), [10, 20, 99]) },
    ],
    hints: [
      'Create a VLAN with "vlan 10", then "name SALES" inside it.',
      '"interface range f0/1 - 2" lets you configure both ports at once.',
      'Access port = "switchport mode access" + "switchport access vlan 10".',
      'On Gi0/1: "switchport mode trunk", "switchport trunk native vlan 99", "switchport trunk allowed vlan 10,20,99".',
    ],
  },
  {
    id: 'router-on-a-stick',
    title: 'Inter-VLAN routing',
    icon: '🪄',
    difficulty: 2,
    summary: 'Route between VLANs with subinterfaces (router-on-a-stick).',
    scenario:
      'SW1 already trunks VLANs 10 and 20 to R1 on Gi0/0. Configure R1 so hosts in each VLAN can use it as their default gateway: .1 in 192.168.10.0/24 and 192.168.20.0/24.',
    devices: [{ name: 'R1', kind: 'router', connected: [gi('0/0')] }],
    topology: {
      nodes: [
        { id: 'R1', label: 'R1', kind: 'router', x: 50, y: 12 },
        { id: 'sw', label: 'SW1', kind: 'switch', x: 50, y: 50 },
        { id: 'a', label: 'VLAN 10', kind: 'pc', x: 18, y: 88, note: '192.168.10.0/24' },
        { id: 'b', label: 'VLAN 20', kind: 'pc', x: 82, y: 88, note: '192.168.20.0/24' },
      ],
      links: [
        { a: 'R1', b: 'sw', label: 'Gi0/0 ↔ trunk' },
        { a: 'sw', b: 'a' },
        { a: 'sw', b: 'b' },
      ],
    },
    tasks: [
      { text: 'Turn on port Gi0/0', check: (d) => iface(d.R1, gi('0/0'))?.shutdown === false },
      {
        text: 'Create Gi0/0.10 for VLAN 10 with address 192.168.10.1/24',
        check: (d) => iface(d.R1, gi('0/0.10'))?.encapsulation?.vlan === 10 && ifaceReady(d.R1, gi('0/0.10'), '192.168.10.1', 24),
      },
      {
        text: 'Create Gi0/0.20 for VLAN 20 with address 192.168.20.1/24',
        check: (d) => iface(d.R1, gi('0/0.20'))?.encapsulation?.vlan === 20 && ifaceReady(d.R1, gi('0/0.20'), '192.168.20.1', 24),
      },
    ],
    hints: [
      'Subinterfaces only come up if the physical interface is up. Start with "interface g0/0" and "no shutdown".',
      'Create a subinterface with "interface g0/0.10".',
      'Inside it: "encapsulation dot1Q 10" first, then "ip address 192.168.10.1 255.255.255.0".',
    ],
  },
  {
    id: 'static-routes',
    title: 'Static and floating routes',
    icon: '🛣️',
    difficulty: 2,
    summary: 'Reach a remote LAN with a primary and a backup static route.',
    scenario:
      'R1 connects to its LAN on Gi0/1, to R2 on Gi0/0 (primary link) and to R3 on Gi0/2 (backup link). R1 must reach the 192.168.2.0/24 LAN behind R2 and R3, preferring R2.',
    devices: [{ name: 'R1', kind: 'router', connected: [gi('0/0'), gi('0/1'), gi('0/2')] }],
    topology: {
      nodes: [
        { id: 'lan', label: 'LAN', kind: 'pc', x: 12, y: 50, note: '192.168.1.0/24' },
        { id: 'R1', label: 'R1', kind: 'router', x: 38, y: 50 },
        { id: 'R2', label: 'R2', kind: 'router', x: 68, y: 18, note: '10.0.12.2' },
        { id: 'R3', label: 'R3', kind: 'router', x: 68, y: 82, note: '10.0.13.2' },
        { id: 'far', label: '192.168.2.0/24', kind: 'server', x: 92, y: 50 },
      ],
      links: [
        { a: 'lan', b: 'R1', label: 'Gi0/1' },
        { a: 'R1', b: 'R2', label: 'Gi0/0 10.0.12.0/30' },
        { a: 'R1', b: 'R3', label: 'Gi0/2 10.0.13.0/30' },
        { a: 'R2', b: 'far' },
        { a: 'R3', b: 'far' },
      ],
    },
    tasks: [
      { text: 'Set Gi0/1 to 192.168.1.1/24 and turn it on', check: (d) => ifaceReady(d.R1, gi('0/1'), '192.168.1.1', 24) },
      { text: 'Set Gi0/0 to 10.0.12.1/30 and turn it on', check: (d) => ifaceReady(d.R1, gi('0/0'), '10.0.12.1', 30) },
      { text: 'Set Gi0/2 to 10.0.13.1/30 and turn it on', check: (d) => ifaceReady(d.R1, gi('0/2'), '10.0.13.1', 30) },
      { text: 'Add a static route to 192.168.2.0/24 through R2 (10.0.12.2)', check: (d) => hasRoute(d.R1, '192.168.2.0', 24, '10.0.12.2', 1) },
      {
        text: 'Add a backup route through R3 (10.0.13.2) with administrative distance 5',
        check: (d) => hasRoute(d.R1, '192.168.2.0', 24, '10.0.13.2', 5),
      },
    ],
    hints: [
      'A /30 mask is 255.255.255.252.',
      'Router interfaces start shut down. Remember "no shutdown".',
      'Static route: "ip route 192.168.2.0 255.255.255.0 10.0.12.2".',
      'A floating route is the same command with a higher AD at the end: "... 10.0.13.2 5".',
    ],
  },
  {
    id: 'ospf',
    title: 'Single-area OSPF',
    icon: '🌐',
    difficulty: 2,
    summary: 'Bring up OSPF area 0 between two routers.',
    scenario:
      'R1 and R2 share the 10.0.12.0/30 link. Each has a LAN. Run OSPF process 1 in area 0 on both routers, set clear router IDs, and stop OSPF hellos going out to the LANs.',
    devices: [
      { name: 'R1', kind: 'router', connected: [gi('0/0'), gi('0/1')] },
      { name: 'R2', kind: 'router', connected: [gi('0/0'), gi('0/1')] },
    ],
    topology: {
      nodes: [
        { id: 'l1', label: 'LAN 1', kind: 'pc', x: 10, y: 50, note: '192.168.1.0/24' },
        { id: 'R1', label: 'R1', kind: 'router', x: 35, y: 50, note: 'RID 1.1.1.1' },
        { id: 'R2', label: 'R2', kind: 'router', x: 65, y: 50, note: 'RID 2.2.2.2' },
        { id: 'l2', label: 'LAN 2', kind: 'pc', x: 90, y: 50, note: '192.168.2.0/24' },
      ],
      links: [
        { a: 'l1', b: 'R1', label: 'Gi0/1' },
        { a: 'R1', b: 'R2', label: 'Gi0/0  10.0.12.0/30  Gi0/0' },
        { a: 'R2', b: 'l2', label: 'Gi0/1' },
      ],
    },
    tasks: [
      { text: 'On R1, set Gi0/0 to 10.0.12.1/30 and Gi0/1 to 192.168.1.1/24, and turn both on', check: (d) => ifaceReady(d.R1, gi('0/0'), '10.0.12.1', 30) && ifaceReady(d.R1, gi('0/1'), '192.168.1.1', 24) },
      { text: 'On R2, set Gi0/0 to 10.0.12.2/30 and Gi0/1 to 192.168.2.1/24, and turn both on', check: (d) => ifaceReady(d.R2, gi('0/0'), '10.0.12.2', 30) && ifaceReady(d.R2, gi('0/1'), '192.168.2.1', 24) },
      { text: 'On R1, start OSPF process 1 with router ID 1.1.1.1', check: (d) => ospfRid(d.R1, '1.1.1.1') },
      { text: 'On R2, start OSPF process 1 with router ID 2.2.2.2', check: (d) => ospfRid(d.R2, '2.2.2.2') },
      { text: 'On R1, run OSPF area 0 on Gi0/0 and Gi0/1', check: (d) => ospfOn(d.R1, gi('0/0')) && ospfOn(d.R1, gi('0/1')) },
      { text: 'On R2, run OSPF area 0 on Gi0/0 and Gi0/1', check: (d) => ospfOn(d.R2, gi('0/0')) && ospfOn(d.R2, gi('0/1')) },
      { text: 'On both routers, make the LAN port Gi0/1 passive', check: (d) => ospfPassive(d.R1, gi('0/1')) && ospfPassive(d.R2, gi('0/1')) },
    ],
    hints: [
      'To change device, tap R1 or R2 above the command line.',
      '"router ospf 1", then "router-id 1.1.1.1".',
      'Network statements use wildcard masks: "network 10.0.12.0 0.0.0.3 area 0".',
      'Or enable OSPF on the interface itself: "ip ospf 1 area 0".',
      '"passive-interface g0/1" inside router ospf.',
    ],
  },
  {
    id: 'acl-standard',
    title: 'Standard ACL',
    icon: '🚧',
    difficulty: 2,
    summary: 'Keep one host away from the server LAN.',
    scenario:
      'The intern PC 192.168.1.50 must not reach the server LAN (192.168.2.0/24, on R1 Gi0/1). Everyone else on 192.168.1.0/24 must still get through. Use a standard ACL and place it correctly.',
    devices: [
      {
        name: 'R1',
        kind: 'router',
        connected: [gi('0/0'), gi('0/1')],
        setup: ['enable', 'conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.1 255.255.255.0', 'no shut', 'int g0/1', 'ip address 192.168.2.1 255.255.255.0', 'no shut', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'users', label: 'Users', kind: 'pc', x: 12, y: 30, note: '192.168.1.0/24' },
        { id: 'intern', label: 'Intern', kind: 'pc', x: 12, y: 75, note: '.50' },
        { id: 'R1', label: 'R1', kind: 'router', x: 50, y: 50 },
        { id: 'srv', label: 'Servers', kind: 'server', x: 88, y: 50, note: '192.168.2.0/24' },
      ],
      links: [
        { a: 'users', b: 'R1', label: 'Gi0/0' },
        { a: 'intern', b: 'R1' },
        { a: 'R1', b: 'srv', label: 'Gi0/1' },
      ],
    },
    tasks: [
      { text: 'Apply a standard access list outbound on Gi0/1, close to the servers', check: (d) => aclType(d.R1, gi('0/1'), 'out') === 'standard' },
      { text: 'Block 192.168.1.50', check: (d) => aclVerdict(d.R1, gi('0/1'), 'out', { protocol: 'tcp', src: '192.168.1.50', dst: '192.168.2.10', port: 80 }) === 'deny' },
      {
        text: 'Let everyone else through, for example 192.168.1.20',
        check: (d) => aclVerdict(d.R1, gi('0/1'), 'out', { protocol: 'tcp', src: '192.168.1.20', dst: '192.168.2.10', port: 80 }) === 'permit',
      },
    ],
    hints: [
      'Standard ACLs match only the source, so put them near the destination.',
      '"access-list 10 deny host 192.168.1.50" then "access-list 10 permit any" in that order, because the first match wins.',
      'Apply it: "interface g0/1" then "ip access-group 10 out".',
      'Without "permit any", the hidden "deny any" at the end blocks everyone.',
    ],
  },
  {
    id: 'acl-extended',
    title: 'Extended ACL',
    icon: '🧱',
    difficulty: 3,
    summary: 'Block only web traffic to one server.',
    scenario:
      'Users on 192.168.1.0/24 must not browse the HTTP site on server 192.168.2.10 (TCP 80), but HTTPS, ping and everything else must keep working. Use an extended ACL close to the source (inbound on Gi0/0).',
    devices: [
      {
        name: 'R1',
        kind: 'router',
        connected: [gi('0/0'), gi('0/1')],
        setup: ['enable', 'conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.1 255.255.255.0', 'no shut', 'int g0/1', 'ip address 192.168.2.1 255.255.255.0', 'no shut', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'users', label: 'Users', kind: 'pc', x: 12, y: 50, note: '192.168.1.0/24' },
        { id: 'R1', label: 'R1', kind: 'router', x: 50, y: 50 },
        { id: 'srv', label: 'Web server', kind: 'server', x: 88, y: 50, note: '192.168.2.10' },
      ],
      links: [
        { a: 'users', b: 'R1', label: 'Gi0/0' },
        { a: 'R1', b: 'srv', label: 'Gi0/1' },
      ],
    },
    tasks: [
      { text: 'Apply an extended access list inbound on Gi0/0', check: (d) => aclType(d.R1, gi('0/0'), 'in') === 'extended' },
      { text: 'Block HTTP (TCP 80) from users to 192.168.2.10', check: (d) => aclVerdict(d.R1, gi('0/0'), 'in', { protocol: 'tcp', src: '192.168.1.25', dst: '192.168.2.10', port: 80 }) === 'deny' },
      { text: 'Keep HTTPS (TCP 443) to the server working', check: (d) => aclVerdict(d.R1, gi('0/0'), 'in', { protocol: 'tcp', src: '192.168.1.25', dst: '192.168.2.10', port: 443 }) === 'permit' },
      { text: 'Keep ping (ICMP) working', check: (d) => aclVerdict(d.R1, gi('0/0'), 'in', { protocol: 'icmp', src: '192.168.1.25', dst: '192.168.2.10' }) === 'permit' },
      { text: 'Keep HTTP to other servers working', check: (d) => aclVerdict(d.R1, gi('0/0'), 'in', { protocol: 'tcp', src: '192.168.1.25', dst: '192.168.2.99', port: 80 }) === 'permit' },
    ],
    hints: [
      'Extended syntax: permit|deny <protocol> <source> <destination> [eq port].',
      '"ip access-list extended NO-HTTP" creates a named ACL you can add lines to.',
      'Line 1: "deny tcp 192.168.1.0 0.0.0.255 host 192.168.2.10 eq 80". Line 2: "permit ip any any".',
      'Apply with "ip access-group NO-HTTP in" on Gi0/0.',
    ],
  },
  {
    id: 'nat-pat',
    title: 'NAT overload (PAT)',
    icon: '🔁',
    difficulty: 2,
    summary: 'Share one public IP with the whole LAN.',
    scenario:
      'R1 connects the LAN (192.168.1.0/24 on Gi0/0) to the ISP (203.0.113.2/30 on Gi0/1, ISP at 203.0.113.1). Give the LAN internet access by translating it to Gi0/1’s address.',
    devices: [
      {
        name: 'R1',
        kind: 'router',
        connected: [gi('0/0'), gi('0/1')],
        setup: ['enable', 'conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.1 255.255.255.0', 'no shut', 'int g0/1', 'ip address 203.0.113.2 255.255.255.252', 'no shut', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'lan', label: 'LAN', kind: 'pc', x: 12, y: 50, note: '192.168.1.0/24' },
        { id: 'R1', label: 'R1', kind: 'router', x: 48, y: 50 },
        { id: 'isp', label: 'ISP', kind: 'cloud', x: 86, y: 50, note: '203.0.113.1' },
      ],
      links: [
        { a: 'lan', b: 'R1', label: 'Gi0/0 inside' },
        { a: 'R1', b: 'isp', label: 'Gi0/1 outside' },
      ],
    },
    tasks: [
      { text: 'Mark Gi0/0 as the NAT inside port', check: (d) => iface(d.R1, gi('0/0'))?.natSide === 'inside' },
      { text: 'Mark Gi0/1 as the NAT outside port', check: (d) => iface(d.R1, gi('0/1'))?.natSide === 'outside' },
      {
        text: 'Use an access list that permits 192.168.1.0/24 in the NAT rule',
        check: (d) => d.R1.nat.rules.some((r) => r.acl && d.R1.acls[r.acl] && aclAllows(d.R1, r.acl, '192.168.1.77')),
      },
      {
        text: 'Translate to Gi0/1’s address with overload (PAT)',
        check: (d) => d.R1.nat.rules.some((r) => r.kind === 'dynamic' && r.iface === gi('0/1') && r.overload),
      },
      { text: 'Add a default route to the ISP (203.0.113.1)', check: (d) => hasRoute(d.R1, '0.0.0.0', 0, '203.0.113.1') },
    ],
    hints: [
      '"ip nat inside" on Gi0/0, "ip nat outside" on Gi0/1.',
      '"access-list 1 permit 192.168.1.0 0.0.0.255" picks who gets translated.',
      '"ip nat inside source list 1 interface g0/1 overload".',
      '"ip route 0.0.0.0 0.0.0.0 203.0.113.1".',
    ],
  },
  {
    id: 'dhcp',
    title: 'DHCP server',
    icon: '📬',
    difficulty: 1,
    summary: 'Hand out addresses to a LAN from the router.',
    scenario:
      'Make R1 the DHCP server for 192.168.1.0/24. Keep .1–.10 for routers and printers. Clients should get R1 (192.168.1.1) as their gateway and 8.8.8.8 for DNS.',
    devices: [
      {
        name: 'R1',
        kind: 'router',
        connected: [gi('0/0')],
        setup: ['enable', 'conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.1 255.255.255.0', 'no shut', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'R1', label: 'R1', kind: 'router', x: 50, y: 15, note: '192.168.1.1' },
        { id: 'sw', label: 'Switch', kind: 'switch', x: 50, y: 50 },
        { id: 'a', label: 'Laptop', kind: 'pc', x: 20, y: 88 },
        { id: 'b', label: 'Phone', kind: 'pc', x: 80, y: 88 },
      ],
      links: [
        { a: 'R1', b: 'sw', label: 'Gi0/0' },
        { a: 'sw', b: 'a' },
        { a: 'sw', b: 'b' },
      ],
    },
    tasks: [
      { text: 'Keep 192.168.1.1 to 192.168.1.10 out of DHCP', check: (d) => d.R1.dhcp.excluded.some((e) => e.start === '192.168.1.1' && e.end === '192.168.1.10') },
      {
        text: 'Create a pool that hands out 192.168.1.0/24',
        check: (d) => Object.values(d.R1.dhcp.pools).some((p) => p.network?.addr === '192.168.1.0' && p.network.mask === '255.255.255.0'),
      },
      { text: 'Give clients 192.168.1.1 as their gateway', check: (d) => Object.values(d.R1.dhcp.pools).some((p) => p.defaultRouter === '192.168.1.1') },
      { text: 'Give clients 8.8.8.8 as their DNS server', check: (d) => Object.values(d.R1.dhcp.pools).some((p) => p.dns === '8.8.8.8') },
    ],
    hints: [
      'Exclusions are global config: "ip dhcp excluded-address 192.168.1.1 192.168.1.10".',
      '"ip dhcp pool LAN" enters pool mode.',
      'In the pool: "network 192.168.1.0 255.255.255.0", "default-router 192.168.1.1", "dns-server 8.8.8.8".',
    ],
  },
  {
    id: 'port-security',
    title: 'Port security',
    icon: '🔒',
    difficulty: 2,
    summary: 'Lock down access ports and disable unused ones.',
    scenario:
      'On SW1, desks on Fa0/1–4 are in VLAN 10. Allow at most 2 devices per port, learn them automatically (sticky), and log violations without shutting the port. Fa0/24 is unused and should be disabled.',
    devices: [{ name: 'SW1', kind: 'switch', connected: [fa(1), fa(2), fa(3), fa(4), fa(24)] }],
    topology: {
      nodes: [
        { id: 'SW1', label: 'SW1', kind: 'switch', x: 50, y: 30 },
        { id: 'a', label: 'Desk 1', kind: 'pc', x: 15, y: 80 },
        { id: 'b', label: 'Desk 2', kind: 'pc', x: 38, y: 80 },
        { id: 'c', label: 'Desk 3', kind: 'pc', x: 62, y: 80 },
        { id: 'e', label: 'Desk 4', kind: 'pc', x: 85, y: 80 },
      ],
      links: [
        { a: 'SW1', b: 'a', label: 'Fa0/1' },
        { a: 'SW1', b: 'b' },
        { a: 'SW1', b: 'c' },
        { a: 'SW1', b: 'e', label: 'Fa0/4' },
      ],
    },
    tasks: [
      { text: 'Make Fa0/1 to Fa0/4 access ports in VLAN 10', check: (d) => [1, 2, 3, 4].every((n) => accessPort(d.SW1, fa(n), 10)) },
      { text: 'Turn on port security on Fa0/1 to Fa0/4', check: (d) => [1, 2, 3, 4].every((n) => iface(d.SW1, fa(n))?.portSecurity?.enabled) },
      { text: 'Allow at most 2 MAC addresses on each port', check: (d) => [1, 2, 3, 4].every((n) => iface(d.SW1, fa(n))?.portSecurity?.max === 2) },
      { text: 'Make the ports learn MAC addresses with sticky', check: (d) => [1, 2, 3, 4].every((n) => iface(d.SW1, fa(n))?.portSecurity?.sticky) },
      { text: 'Set the violation mode to restrict', check: (d) => [1, 2, 3, 4].every((n) => iface(d.SW1, fa(n))?.portSecurity?.violation === 'restrict') },
      { text: 'Shut down the unused port Fa0/24', check: (d) => iface(d.SW1, fa(24))?.shutdown === true },
    ],
    hints: [
      '"interface range f0/1 - 4" saves a lot of typing.',
      'Port security only works on access ports: "switchport mode access" first.',
      '"switchport port-security", then "... maximum 2", "... mac-address sticky", "... violation restrict".',
    ],
  },
  {
    id: 'ssh',
    title: 'Secure remote access (SSH)',
    icon: '🔑',
    difficulty: 2,
    summary: 'Replace Telnet with SSH version 2.',
    scenario:
      'Set R1 up for secure management: a hostname and domain name for the keys, RSA keys of at least 1024 bits, SSH version 2, a local admin user, an enable secret, and VTY lines that only accept SSH.',
    devices: [{ name: 'R1', kind: 'router', connected: [gi('0/0')] }],
    topology: {
      nodes: [
        { id: 'admin', label: 'Admin PC', kind: 'pc', x: 15, y: 50 },
        { id: 'R1', label: 'R1', kind: 'router', x: 70, y: 50 },
      ],
      links: [{ a: 'admin', b: 'R1', label: 'SSH (TCP 22)' }],
    },
    tasks: [
      { text: 'Set the hostname to R1', check: (d) => d.R1.hostname === 'R1' },
      { text: 'Set a domain name (any name works)', check: (d) => !!d.R1.domainName },
      { text: 'Create RSA keys of 1024 bits or more', check: (d) => (d.R1.rsaKeyBits ?? 0) >= 1024 },
      { text: 'Use SSH version 2', check: (d) => d.R1.sshVersion === 2 },
      { text: 'Create a local user (any name and password)', check: (d) => Object.keys(d.R1.users).length > 0 },
      { text: 'Set an enable secret (any password)', check: (d) => !!d.R1.enableSecret },
      { text: 'Make the VTY lines ask for a local username', check: (d) => d.R1.lines.vty.login === 'local' },
      { text: 'Make the VTY lines accept SSH only', check: (d) => d.R1.lines.vty.transport === 'ssh' },
    ],
    hints: [
      'Order matters for the keys: "hostname R1" and "ip domain-name lab.local" come first.',
      '"crypto key generate rsa modulus 2048".',
      '"ip ssh version 2", "username admin secret PASSWORD", "enable secret PASSWORD".',
      '"line vty 0 4", then "login local" and "transport input ssh".',
    ],
  },
  {
    id: 'etherchannel',
    title: 'EtherChannel (LACP)',
    icon: '🔗',
    difficulty: 3,
    summary: 'Bundle two uplinks into one logical trunk.',
    scenario:
      'SW1 and SW2 are connected by Gi0/1 and Gi0/2. Bundle both links into Port-channel 1 using LACP, and make the bundle an 802.1Q trunk on both switches.',
    devices: [
      { name: 'SW1', kind: 'switch', connected: [gi('0/1'), gi('0/2')] },
      { name: 'SW2', kind: 'switch', connected: [gi('0/1'), gi('0/2')] },
    ],
    topology: {
      nodes: [
        { id: 'SW1', label: 'SW1', kind: 'switch', x: 25, y: 50 },
        { id: 'SW2', label: 'SW2', kind: 'switch', x: 75, y: 50 },
      ],
      links: [{ a: 'SW1', b: 'SW2', label: 'Gi0/1 + Gi0/2 = Po1' }],
    },
    tasks: [
      {
        text: 'On SW1, put Gi0/1 and Gi0/2 in channel-group 1 using LACP',
        check: (d) => [gi('0/1'), gi('0/2')].every((n) => isLacp(iface(d.SW1, n)?.channelGroup, 1)),
      },
      {
        text: 'On SW2, put Gi0/1 and Gi0/2 in channel-group 1 using LACP',
        check: (d) => [gi('0/1'), gi('0/2')].every((n) => isLacp(iface(d.SW2, n)?.channelGroup, 1)),
      },
      {
        text: 'Set at least one side to active, because two passive sides never connect',
        check: (d) => [d.SW1, d.SW2].some((s) => iface(s, gi('0/1'))?.channelGroup?.mode === 'active'),
      },
      { text: 'Make Port-channel 1 a trunk on both switches', check: (d) => trunkPort(d.SW1, 'Port-channel1') && trunkPort(d.SW2, 'Port-channel1') },
    ],
    hints: [
      'To change device, tap SW1 or SW2 above the command line.',
      '"interface range g0/1 - 2" then "channel-group 1 mode active".',
      'LACP modes are active and passive; PAgP uses desirable and auto.',
      'Then "interface port-channel 1" and "switchport mode trunk".',
    ],
  },
  {
    id: 'spanning-tree',
    title: 'Spanning tree',
    icon: '',
    difficulty: 2,
    summary: 'Choose the root bridge and protect the PC ports.',
    scenario:
      'SW1 is the main switch and SW2 connects the PCs. Both carry VLANs 10 and 20. Nobody has chosen a root bridge, so the switches picked one by themselves. Make SW1 the root, use the faster version of spanning tree, and protect the PC ports on SW2.',
    devices: [
      { name: 'SW1', kind: 'switch', connected: [gi('0/1'), gi('0/2')], setup: ['enable', 'configure terminal', 'vlan 10,20', 'interface range g0/1 - 2', 'switchport mode trunk', 'end'] },
      { name: 'SW2', kind: 'switch', connected: [fa(1), fa(2), gi('0/1'), gi('0/2')], setup: ['enable', 'configure terminal', 'vlan 10,20', 'interface range g0/1 - 2', 'switchport mode trunk', 'interface range f0/1 - 2', 'switchport mode access', 'switchport access vlan 10', 'end'] },
    ],
    topology: {
      nodes: [
        { id: 'SW1', label: 'SW1', kind: 'switch', x: 50, y: 16 },
        { id: 'SW2', label: 'SW2', kind: 'switch', x: 50, y: 56 },
        { id: 'pc1', label: 'PC1', kind: 'pc', x: 15, y: 88, note: 'Fa0/1' },
        { id: 'pc2', label: 'PC2', kind: 'pc', x: 85, y: 88, note: 'Fa0/2' },
      ],
      links: [
        { a: 'SW1', b: 'SW2', label: 'Gi0/1 and Gi0/2' },
        { a: 'SW2', b: 'pc1' },
        { a: 'SW2', b: 'pc2' },
      ],
    },
    tasks: [
      { text: 'Use rapid spanning tree on both switches', check: (d) => d.SW1.stpMode === 'rapid-pvst' && d.SW2.stpMode === 'rapid-pvst' },
      { text: 'Make SW1 the root for VLANs 10 and 20', check: (d) => [10, 20].every((v) => bridgePriority(d.SW1, v) < 32768 && bridgePriority(d.SW1, v) < bridgePriority(d.SW2, v)) },
      { text: 'Turn on PortFast for Fa0/1 and Fa0/2 on SW2', check: (d) => [fa(1), fa(2)].every((n) => iface(d.SW2, n)?.portfast) },
      { text: 'Turn on BPDU guard for the same two ports', check: (d) => [fa(1), fa(2)].every((n) => iface(d.SW2, n)?.bpduguard) },
    ],
    hints: [
      '"spanning-tree mode rapid-pvst" goes on each switch.',
      'The lowest priority becomes root. "spanning-tree vlan 10,20 root primary" lowers it for you.',
      'On SW2: "interface range f0/1 - 2", then "spanning-tree portfast" and "spanning-tree bpduguard enable".',
      '"show spanning-tree" shows the priority of each VLAN.',
    ],
  },
  {
    id: 'ipv6',
    title: 'IPv6 addresses and routes',
    icon: '',
    difficulty: 2,
    summary: 'Turn on IPv6 routing and reach another network.',
    scenario:
      'The office is adding IPv6. R1 connects the office network, 2001:db8:1:1::/64, to R2. The branch network, 2001:db8:1:2::/64, is behind R2. Give R1 its addresses and a route to the branch.',
    devices: [{ name: 'R1', kind: 'router', connected: [gi('0/0'), gi('0/1')] }],
    topology: {
      nodes: [
        { id: 'pc', label: 'Office', kind: 'pc', x: 18, y: 80, note: '2001:db8:1:1::/64' },
        { id: 'R1', label: 'R1', kind: 'router', x: 18, y: 22 },
        { id: 'R2', label: 'R2', kind: 'router', x: 82, y: 22, note: '2001:db8:1:12::2' },
        { id: 'branch', label: 'Branch', kind: 'pc', x: 82, y: 80, note: '2001:db8:1:2::/64' },
      ],
      links: [
        { a: 'pc', b: 'R1', label: 'Gi0/1' },
        { a: 'R1', b: 'R2', label: 'Gi0/0' },
        { a: 'R2', b: 'branch' },
      ],
    },
    tasks: [
      { text: 'Turn on IPv6 routing', check: (d) => d.R1.ipv6Routing },
      { text: 'Give Gi0/1 the address 2001:db8:1:1::1/64 and turn it on', check: (d) => v6On(d.R1, gi('0/1'), '2001:DB8:1:1::1/64') },
      { text: 'Give Gi0/0 the address 2001:db8:1:12::1/64 and turn it on', check: (d) => v6On(d.R1, gi('0/0'), '2001:DB8:1:12::1/64') },
      { text: 'Add a route to 2001:db8:1:2::/64 through 2001:db8:1:12::2', check: (d) => d.R1.ipv6Routes.some((r) => r.prefix === '2001:DB8:1:2::/64' && r.nextHop === '2001:DB8:1:12::2') },
    ],
    hints: [
      'Routers don’t forward IPv6 until you enter "ipv6 unicast-routing".',
      'The prefix length goes right after the address: "ipv6 address 2001:db8:1:1::1/64".',
      '"ipv6 route 2001:db8:1:2::/64 2001:db8:1:12::2".',
      'Check with "show ipv6 interface brief" and "show ipv6 route".',
    ],
  },
  {
    id: 'ntp-syslog',
    title: 'Clocks and logs',
    icon: '',
    difficulty: 1,
    summary: 'Set the time from a server and send logs to one place.',
    scenario:
      'When something breaks, you need logs from every device with the right time on them. Point R1 at the time server 192.168.1.20 and the log server 192.168.1.30. Send warnings and anything more serious.',
    devices: [
      { name: 'R1', kind: 'router', connected: [gi('0/0')], setup: ['enable', 'configure terminal', 'interface g0/0', 'ip address 192.168.1.1 255.255.255.0', 'no shutdown', 'end'] },
    ],
    topology: {
      nodes: [
        { id: 'R1', label: 'R1', kind: 'router', x: 50, y: 20, note: '192.168.1.1' },
        { id: 'ntp', label: 'Time server', kind: 'server', x: 20, y: 76, note: '192.168.1.20' },
        { id: 'log', label: 'Log server', kind: 'server', x: 80, y: 76, note: '192.168.1.30' },
      ],
      links: [
        { a: 'R1', b: 'ntp', label: 'NTP' },
        { a: 'R1', b: 'log', label: 'Syslog' },
      ],
    },
    tasks: [
      { text: 'Get the time from 192.168.1.20', check: (d) => d.R1.ntpServers.includes('192.168.1.20') },
      { text: 'Send logs to 192.168.1.30', check: (d) => d.R1.loggingHosts.includes('192.168.1.30') },
      { text: 'Send only warnings and more serious messages', check: (d) => d.R1.loggingTrap === 4 },
      { text: 'Save the configuration', check: (d) => isSaved(d.R1) },
    ],
    hints: [
      '"ntp server 192.168.1.20".',
      '"logging host 192.168.1.30".',
      'Warnings are level 4. Lower numbers are more serious. "logging trap warnings" sends levels 0 to 4.',
      'Type "end", then "copy running-config startup-config".',
    ],
  },
];

/** The saved settings match the ones running now. */
const isSaved = (d: DeviceState): boolean => d.saved === runningConfig(d).slice(2).join('\n');

const v6On = (d: DeviceState, name: string, addr: string): boolean => isUp(d, name) && !!d.interfaces[name]?.ipv6?.includes(addr);

function isLacp(cg: { id: number; mode: string } | undefined, id: number): boolean {
  return !!cg && cg.id === id && (cg.mode === 'active' || cg.mode === 'passive');
}

/** First matching line for this source address (standard-ACL style). */
function aclAllows(d: DeviceState, name: string, src: string): boolean {
  const hit = d.acls[name]?.entries.find((e) => e.remark === undefined && endpointMatches(e.src, src));
  return hit?.action === 'permit';
}
