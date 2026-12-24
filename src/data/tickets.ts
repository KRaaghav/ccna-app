// Repair tickets: networks that are already configured but broken. You get a
// complaint, not instructions. All scenarios and addressing are original.

import { accessPort, aclVerdict, allowedVlansAre, hasRoute, iface, ifaceReady, ospfOn, ospfPassive, trunkPort } from '../lib/ios/checks';
import { endpointMatches } from '../lib/ios/acl';
import { DeviceState } from '../lib/ios/types';
import { Lab, LABS } from './labs';

export interface Ticket extends Lab {
  ticket: {
    /** Who's complaining. */
    from: string;
    /** What they say. Symptoms only, never the cause. */
    says: string;
    /** Shown once it's fixed: what was wrong and how to spot it next time. */
    cause: string;
  };
}

const fa = (n: number) => `FastEthernet0/${n}`;
const gi = (n: string) => `GigabitEthernet${n}`;
const start = (name: string) => ['enable', 'conf t', `hostname ${name}`];

const natAllows = (d: DeviceState, src: string) =>
  d.nat.rules.some((r) => r.kind === 'dynamic' && r.overload && r.acl && d.acls[r.acl]?.entries.find((e) => e.remark === undefined && endpointMatches(e.src, src))?.action === 'permit');

const lacp = (d: DeviceState, n: string) => iface(d, n)?.channelGroup?.mode;

export const TICKETS: Ticket[] = [
  {
    id: 'fix-printer',
    title: 'The invisible printer',
    icon: '',
    difficulty: 1,
    summary: 'One device on the switch can’t be reached by its own team.',
    scenario: 'Finance PCs and their printer belong in VLAN 20. The PCs on Fa0/1 and Fa0/2 work with each other. The printer is on Fa0/3.',
    ticket: {
      from: 'Finance',
      says: 'We moved the printer to a new desk. It has power and its link light is on, but nobody can print.',
      cause: 'Fa0/3 was still in VLAN 1, the default. A link light only proves Layer 1. "show vlan brief" lists which ports are in which VLAN, so an access port in the wrong place stands out.',
    },
    devices: [
      {
        name: 'SW1',
        kind: 'switch',
        connected: [fa(1), fa(2), fa(3)],
        setup: [...start('SW1'), 'vlan 20', 'name FINANCE', 'exit', 'int range f0/1 - 2', 'switchport mode access', 'switchport access vlan 20', 'int f0/3', 'switchport mode access', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'SW1', label: 'SW1', kind: 'switch', x: 50, y: 25 },
        { id: 'a', label: 'PC 1', kind: 'pc', x: 15, y: 82, note: 'Fa0/1' },
        { id: 'b', label: 'PC 2', kind: 'pc', x: 50, y: 82, note: 'Fa0/2' },
        { id: 'p', label: 'Printer', kind: 'server', x: 85, y: 82, note: 'Fa0/3' },
      ],
      links: [
        { a: 'SW1', b: 'a' },
        { a: 'SW1', b: 'b' },
        { a: 'SW1', b: 'p' },
      ],
    },
    tasks: [
      { text: 'Finance PCs can reach the printer', check: (d) => accessPort(d.SW1, fa(3), 20) && accessPort(d.SW1, fa(1), 20) && iface(d.SW1, fa(3))?.shutdown === false },
      { text: 'Both PCs still reach each other', check: (d) => accessPort(d.SW1, fa(1), 20) && accessPort(d.SW1, fa(2), 20) },
    ],
    hints: ['The link is up, so look one layer higher. Which VLAN is each port in?', 'Run "show vlan brief" and find Fa0/3.', 'On Fa0/3: "switchport access vlan 20".'],
  },
  {
    id: 'fix-gateway',
    title: 'No way out',
    icon: '',
    difficulty: 1,
    summary: 'The office can reach everything inside and nothing outside.',
    scenario: 'R1 connects the office (Gi0/0) to the internet provider (Gi0/1). The provider’s router is 198.51.100.1. NAT is handled by the provider.',
    ticket: {
      from: 'Front desk',
      says: 'File shares work fine, but no website has loaded since the router was replaced last night.',
      cause: 'The default route pointed at 198.51.100.3, where nothing exists. "show ip route" names the gateway of last resort. Always compare it with the next hop you were given.',
    },
    devices: [
      {
        name: 'R1',
        kind: 'router',
        connected: [gi('0/0'), gi('0/1')],
        setup: [...start('R1'), 'int g0/0', 'ip address 10.20.0.1 255.255.255.0', 'no shut', 'int g0/1', 'ip address 198.51.100.2 255.255.255.248', 'no shut', 'exit', 'ip route 0.0.0.0 0.0.0.0 198.51.100.3', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'lan', label: 'Office', kind: 'pc', x: 12, y: 50, note: '10.20.0.0/24' },
        { id: 'R1', label: 'R1', kind: 'router', x: 48, y: 50 },
        { id: 'isp', label: 'Provider', kind: 'cloud', x: 86, y: 50, note: '198.51.100.1' },
      ],
      links: [
        { a: 'lan', b: 'R1', label: 'Gi0/0' },
        { a: 'R1', b: 'isp', label: 'Gi0/1' },
      ],
    },
    tasks: [
      { text: 'Websites load: traffic for the internet goes to the provider', check: (d) => hasRoute(d.R1, '0.0.0.0', 0, '198.51.100.1') && ifaceReady(d.R1, gi('0/1'), '198.51.100.2', 29) },
      { text: 'No traffic is sent to an address that isn’t there', check: (d) => d.R1.routes.every((r) => r.nextHop === '198.51.100.1') },
      { text: 'The office can still reach R1', check: (d) => ifaceReady(d.R1, gi('0/0'), '10.20.0.1', 24) },
    ],
    hints: ['Inside works and outside doesn’t. What tells R1 where to send unknown destinations?', '"show ip route" shows the gateway of last resort. Compare it with the diagram.', 'Remove the old route with "no ip route 0.0.0.0 0.0.0.0 198.51.100.3", then add one to 198.51.100.1.'],
  },
  {
    id: 'fix-phones',
    title: 'Silent phones',
    icon: '',
    difficulty: 2,
    summary: 'Computers work across the link, but phones don’t.',
    scenario: 'SW1 connects to the core switch on Gi0/1. Staff PCs are in VLAN 10, printers in VLAN 20 and phones in VLAN 30.',
    ticket: {
      from: 'Reception',
      says: 'All the desk phones say ‘registering’ and never finish. Computers at the same desks are fine.',
      cause: 'VLAN 30 existed but wasn’t allowed on the trunk, so phone frames were dropped at Gi0/1. "show interfaces trunk" lists the allowed VLANs. Adding with "allowed vlan add 30" keeps the others.',
    },
    devices: [
      {
        name: 'SW1',
        kind: 'switch',
        connected: [fa(1), fa(2), fa(3), gi('0/1')],
        setup: [...start('SW1'), 'vlan 10', 'name STAFF', 'vlan 20', 'name PRINT', 'vlan 30', 'name VOICE', 'exit', 'int f0/1', 'switchport mode access', 'switchport access vlan 10', 'int f0/2', 'switchport mode access', 'switchport access vlan 20', 'int f0/3', 'switchport mode access', 'switchport access vlan 30', 'int g0/1', 'switchport mode trunk', 'switchport trunk allowed vlan 10,20', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'core', label: 'Core', kind: 'switch', x: 50, y: 12 },
        { id: 'SW1', label: 'SW1', kind: 'switch', x: 50, y: 50 },
        { id: 'a', label: 'PC', kind: 'pc', x: 15, y: 88, note: 'VLAN 10' },
        { id: 'b', label: 'Printer', kind: 'server', x: 50, y: 88, note: 'VLAN 20' },
        { id: 'c', label: 'Phone', kind: 'pc', x: 85, y: 88, note: 'VLAN 30' },
      ],
      links: [
        { a: 'core', b: 'SW1', label: 'Gi0/1' },
        { a: 'SW1', b: 'a' },
        { a: 'SW1', b: 'b' },
        { a: 'SW1', b: 'c' },
      ],
    },
    tasks: [
      { text: 'Phones reach the core switch', check: (d) => trunkPort(d.SW1, gi('0/1')) && allowed(d.SW1, 30) && accessPort(d.SW1, fa(3), 30) },
      { text: 'PCs and printers still reach the core switch', check: (d) => trunkPort(d.SW1, gi('0/1')) && allowed(d.SW1, 10) && allowed(d.SW1, 20) },
      { text: 'Only VLANs 10, 20 and 30 cross the link', check: (d) => allowedVlansAre(d.SW1, gi('0/1'), [10, 20, 30]) },
    ],
    hints: ['Everything except one VLAN crosses the link. What decides which VLANs cross a trunk?', 'Compare "show vlan brief" with "show interfaces trunk".', 'On Gi0/1: "switchport trunk allowed vlan add 30". Leaving out "add" would replace the whole list.'],
  },
  {
    id: 'fix-dhcp',
    title: 'Addresses, but no internet',
    icon: '',
    difficulty: 1,
    summary: 'Laptops get an address and still can’t leave their network.',
    scenario: 'R1 is the DHCP server and the gateway for 172.18.5.0/24. Its own address on Gi0/0 is 172.18.5.1.',
    ticket: {
      from: 'Library',
      says: 'Laptops join the network and get an address. They can see each other but nothing else.',
      cause: 'The DHCP pool handed out 172.18.5.254 as the default gateway, and no device has that address. When clients get an address but can’t leave their subnet, check the gateway they were given.',
    },
    devices: [
      {
        name: 'R1',
        kind: 'router',
        connected: [gi('0/0'), gi('0/1')],
        setup: [...start('R1'), 'int g0/0', 'ip address 172.18.5.1 255.255.255.0', 'no shut', 'exit', 'ip dhcp excluded-address 172.18.5.1 172.18.5.20', 'ip dhcp pool LIBRARY', 'network 172.18.5.0 255.255.255.0', 'default-router 172.18.5.254', 'dns-server 9.9.9.9', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'R1', label: 'R1', kind: 'router', x: 50, y: 14, note: '172.18.5.1' },
        { id: 'sw', label: 'Switch', kind: 'switch', x: 50, y: 50 },
        { id: 'a', label: 'Laptop', kind: 'pc', x: 20, y: 88 },
        { id: 'b', label: 'Laptop', kind: 'pc', x: 80, y: 88 },
      ],
      links: [
        { a: 'R1', b: 'sw', label: 'Gi0/0' },
        { a: 'sw', b: 'a' },
        { a: 'sw', b: 'b' },
      ],
    },
    tasks: [
      { text: 'Laptops are given a gateway that exists', check: (d) => ifaceReady(d.R1, gi('0/0'), '172.18.5.1', 24) && Object.values(d.R1.dhcp.pools).some((p) => p.network?.addr === '172.18.5.0' && p.defaultRouter === '172.18.5.1') },
      { text: 'R1’s own address is never handed out', check: (d) => d.R1.dhcp.excluded.some((e) => e.start === '172.18.5.1') },
    ],
    hints: ['They have addresses, so DHCP is answering. What else does DHCP hand out?', '"show running-config" shows the pool. Compare its default router with R1’s address.', '"ip dhcp pool LIBRARY", then "default-router 172.18.5.1".'],
  },
  {
    id: 'fix-link',
    title: 'Neighbors who can’t talk',
    icon: '',
    difficulty: 2,
    summary: 'Both ends of a link are up, but pings fail.',
    scenario: 'R1 and R2 are joined by one cable on Gi0/0. The link uses 10.9.0.0/30, and R1 is 10.9.0.1.',
    ticket: {
      from: 'Night shift',
      says: 'We set up the new link and both sides say up/up. R1 and R2 still can’t ping each other.',
      cause: 'R2 used 10.9.0.6/30, which is in the next block (10.9.0.4 to 10.9.0.7). A /30 has just two usable addresses, so if R1 is .1, R2 has to be .2.',
    },
    devices: [
      { name: 'R1', kind: 'router', connected: [gi('0/0')], setup: [...start('R1'), 'int g0/0', 'ip address 10.9.0.1 255.255.255.252', 'no shut', 'end'] },
      { name: 'R2', kind: 'router', connected: [gi('0/0')], setup: [...start('R2'), 'int g0/0', 'ip address 10.9.0.6 255.255.255.252', 'no shut', 'end'] },
    ],
    topology: {
      nodes: [
        { id: 'R1', label: 'R1', kind: 'router', x: 22, y: 50, note: 'Gi0/0' },
        { id: 'R2', label: 'R2', kind: 'router', x: 78, y: 50, note: 'Gi0/0' },
      ],
      links: [{ a: 'R1', b: 'R2', label: '10.9.0.0/30' }],
    },
    tasks: [
      { text: 'R1 and R2 can ping each other', check: (d) => ifaceReady(d.R1, gi('0/0'), '10.9.0.1', 30) && ifaceReady(d.R2, gi('0/0'), '10.9.0.2', 30) },
      { text: 'R1 keeps its address', check: (d) => ifaceReady(d.R1, gi('0/0'), '10.9.0.1', 30) },
    ],
    hints: ['Up/up means the cable is fine. Are both addresses in the same subnet?', 'A /30 goes up in blocks of 4: .0, .4, .8. Check both sides with "show ip interface brief".', 'On R2 Gi0/0: "ip address 10.9.0.2 255.255.255.252".'],
  },
  {
    id: 'fix-ospf',
    title: 'The quiet router',
    icon: '',
    difficulty: 2,
    summary: 'OSPF runs on both routers, but they never become neighbors.',
    scenario: 'R1 and R2 run OSPF area 0 over Gi0/0. Each has users on Gi0/1, where OSPF should stay quiet.',
    ticket: {
      from: 'Network team',
      says: 'Addresses are right and R1 can ping R2, but neither router learns the other’s users.',
      cause: 'Gi0/0 on R2 was passive, so R2 sent no hellos on the link and no neighbor could form. Passive belongs on ports that face users, never on a link to another router. "show ip protocols" lists passive interfaces.',
    },
    devices: [
      {
        name: 'R1',
        kind: 'router',
        connected: [gi('0/0'), gi('0/1')],
        setup: [...start('R1'), 'int g0/0', 'ip address 10.4.0.1 255.255.255.252', 'no shut', 'int g0/1', 'ip address 10.41.0.1 255.255.255.0', 'no shut', 'router ospf 1', 'router-id 1.1.1.1', 'network 10.4.0.0 0.0.0.3 area 0', 'network 10.41.0.0 0.0.0.255 area 0', 'passive-interface g0/1', 'end'],
      },
      {
        name: 'R2',
        kind: 'router',
        connected: [gi('0/0'), gi('0/1')],
        setup: [...start('R2'), 'int g0/0', 'ip address 10.4.0.2 255.255.255.252', 'no shut', 'int g0/1', 'ip address 10.42.0.1 255.255.255.0', 'no shut', 'router ospf 1', 'router-id 2.2.2.2', 'network 10.4.0.0 0.0.0.3 area 0', 'network 10.42.0.0 0.0.0.255 area 0', 'passive-interface g0/0', 'passive-interface g0/1', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'l1', label: 'Users', kind: 'pc', x: 10, y: 50, note: '10.41.0.0/24' },
        { id: 'R1', label: 'R1', kind: 'router', x: 36, y: 50 },
        { id: 'R2', label: 'R2', kind: 'router', x: 64, y: 50 },
        { id: 'l2', label: 'Users', kind: 'pc', x: 90, y: 50, note: '10.42.0.0/24' },
      ],
      links: [
        { a: 'l1', b: 'R1', label: 'Gi0/1' },
        { a: 'R1', b: 'R2', label: 'Gi0/0' },
        { a: 'R2', b: 'l2', label: 'Gi0/1' },
      ],
    },
    tasks: [
      { text: 'R1 and R2 can become neighbors', check: (d) => [d.R1, d.R2].every((r) => ospfOn(r, gi('0/0')) && !ospfPassive(r, gi('0/0'))) },
      { text: 'Both user networks are still shared', check: (d) => ospfOn(d.R1, gi('0/1')) && ospfOn(d.R2, gi('0/1')) },
      { text: 'No hellos are sent toward users', check: (d) => ospfPassive(d.R1, gi('0/1')) && ospfPassive(d.R2, gi('0/1')) },
    ],
    hints: ['Neighbors form from hellos. Is each router sending them on Gi0/0?', 'Compare "show ip protocols" on R1 and R2.', 'On R2: "router ospf 1", then "no passive-interface g0/0".'],
  },
  {
    id: 'fix-acl',
    title: 'The rule that blocked everything',
    icon: '',
    difficulty: 2,
    summary: 'A small security change took down more than planned.',
    scenario: 'R1 filters traffic coming in from users on Gi0/0. The rule should block Telnet (TCP 23) and nothing else.',
    ticket: {
      from: 'Help desk',
      says: 'Security blocked Telnet at noon. Since 12:01 nobody can open anything at all.',
      cause: 'The list had a deny line and nothing else. Every ACL ends with a hidden "deny any", so a list with no permit blocks all traffic. After the deny lines you need "permit ip any any".',
    },
    devices: [
      {
        name: 'R1',
        kind: 'router',
        connected: [gi('0/0'), gi('0/1')],
        setup: [...start('R1'), 'int g0/0', 'ip address 10.60.0.1 255.255.255.0', 'no shut', 'int g0/1', 'ip address 10.61.0.1 255.255.255.0', 'no shut', 'exit', 'ip access-list extended NO-TELNET', 'deny tcp any any eq 23', 'exit', 'int g0/0', 'ip access-group NO-TELNET in', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'u', label: 'Users', kind: 'pc', x: 12, y: 50, note: '10.60.0.0/24' },
        { id: 'R1', label: 'R1', kind: 'router', x: 50, y: 50 },
        { id: 's', label: 'Servers', kind: 'server', x: 88, y: 50, note: '10.61.0.0/24' },
      ],
      links: [
        { a: 'u', b: 'R1', label: 'Gi0/0' },
        { a: 'R1', b: 's', label: 'Gi0/1' },
      ],
    },
    tasks: [
      { text: 'Users can open the secure site (TCP 443)', check: (d) => aclVerdict(d.R1, gi('0/0'), 'in', { protocol: 'tcp', src: '10.60.0.30', dst: '10.61.0.8', port: 443 }) === 'permit' },
      { text: 'Users can look up names (UDP 53)', check: (d) => aclVerdict(d.R1, gi('0/0'), 'in', { protocol: 'udp', src: '10.60.0.30', dst: '10.61.0.9', port: 53 }) === 'permit' },
      { text: 'Telnet stays blocked', check: (d) => aclVerdict(d.R1, gi('0/0'), 'in', { protocol: 'tcp', src: '10.60.0.30', dst: '10.61.0.8', port: 23 }) === 'deny' },
    ],
    hints: ['Don’t just remove the list. Telnet still has to be blocked.', '"show access-lists" shows one line. What happens to traffic that matches no line?', '"ip access-list extended NO-TELNET", then "permit ip any any".'],
  },
  {
    id: 'fix-nat',
    title: 'Half the office is offline',
    icon: '',
    difficulty: 3,
    summary: 'One floor has internet and the other doesn’t.',
    scenario: 'R1 translates both floors to its outside address on Gi0/2. Floor 1 is 192.168.71.0/24 on Gi0/0, floor 2 is 192.168.72.0/24 on Gi0/1.',
    ticket: {
      from: 'Floor 2',
      says: 'Floor 1 has internet and we don’t. We can still reach their shared printer.',
      cause: 'Two things were missing for floor 2: Gi0/1 wasn’t marked "ip nat inside", and the NAT access list only matched floor 1. A new subnet needs both. Finding one fault doesn’t mean you’re done, so always test again.',
    },
    devices: [
      {
        name: 'R1',
        kind: 'router',
        connected: [gi('0/0'), gi('0/1'), gi('0/2')],
        setup: [...start('R1'), 'int g0/0', 'ip address 192.168.71.1 255.255.255.0', 'ip nat inside', 'no shut', 'int g0/1', 'ip address 192.168.72.1 255.255.255.0', 'no shut', 'int g0/2', 'ip address 203.0.113.10 255.255.255.252', 'ip nat outside', 'no shut', 'exit', 'access-list 7 permit 192.168.71.0 0.0.0.255', 'ip nat inside source list 7 interface g0/2 overload', 'ip route 0.0.0.0 0.0.0.0 203.0.113.9', 'end'],
      },
    ],
    topology: {
      nodes: [
        { id: 'a', label: 'Floor 1', kind: 'pc', x: 14, y: 20, note: '192.168.71.0/24' },
        { id: 'b', label: 'Floor 2', kind: 'pc', x: 14, y: 80, note: '192.168.72.0/24' },
        { id: 'R1', label: 'R1', kind: 'router', x: 52, y: 50 },
        { id: 'isp', label: 'Internet', kind: 'cloud', x: 88, y: 50 },
      ],
      links: [
        { a: 'a', b: 'R1', label: 'Gi0/0' },
        { a: 'b', b: 'R1', label: 'Gi0/1' },
        { a: 'R1', b: 'isp', label: 'Gi0/2' },
      ],
    },
    tasks: [
      { text: 'Traffic from floor 2 is picked up for translation', check: (d) => iface(d.R1, gi('0/1'))?.natSide === 'inside' },
      { text: 'Floor 2 addresses are allowed to be translated', check: (d) => natAllows(d.R1, '192.168.72.25') },
      { text: 'Floor 1 still has internet', check: (d) => iface(d.R1, gi('0/0'))?.natSide === 'inside' && iface(d.R1, gi('0/2'))?.natSide === 'outside' && natAllows(d.R1, '192.168.71.25') },
    ],
    hints: ['Routing works, because floor 2 reaches the printer. What is different about how each floor is translated?', 'Compare Gi0/0 and Gi0/1 in "show running-config", then look at "show access-lists".', 'Gi0/1 needs "ip nat inside", and list 7 needs "permit 192.168.72.0 0.0.0.255".'],
  },
  {
    id: 'fix-native',
    title: 'The mismatch message',
    icon: '',
    difficulty: 2,
    summary: 'Two switches log the same warning every minute.',
    scenario: 'SW1 and SW2 share a trunk on Gi0/1. The design says the native VLAN is 99 on both ends.',
    ticket: {
      from: 'Monitoring',
      says: 'Both switches keep logging ‘native VLAN mismatch’ on Gi0/1, and some traffic turns up in the wrong VLAN.',
      cause: 'SW2 still used native VLAN 1. Untagged frames sent from VLAN 99 landed in VLAN 1 on the other side. The native VLAN has to match on both ends of a trunk. "show interfaces trunk" has a native VLAN column.',
    },
    devices: [
      { name: 'SW1', kind: 'switch', connected: [gi('0/1')], setup: [...start('SW1'), 'vlan 99', 'name NATIVE', 'exit', 'int g0/1', 'switchport mode trunk', 'switchport trunk native vlan 99', 'end'] },
      { name: 'SW2', kind: 'switch', connected: [gi('0/1')], setup: [...start('SW2'), 'vlan 99', 'name NATIVE', 'exit', 'int g0/1', 'switchport mode trunk', 'end'] },
    ],
    topology: {
      nodes: [
        { id: 'SW1', label: 'SW1', kind: 'switch', x: 24, y: 50 },
        { id: 'SW2', label: 'SW2', kind: 'switch', x: 76, y: 50 },
      ],
      links: [{ a: 'SW1', b: 'SW2', label: 'Gi0/1 trunk' }],
    },
    tasks: [
      { text: 'The warning stops: both ends use the same native VLAN', check: (d) => iface(d.SW1, gi('0/1'))?.nativeVlan === iface(d.SW2, gi('0/1'))?.nativeVlan },
      { text: 'The native VLAN follows the design', check: (d) => [d.SW1, d.SW2].every((s) => iface(s, gi('0/1'))?.nativeVlan === 99) },
      { text: 'The link is still a trunk', check: (d) => trunkPort(d.SW1, gi('0/1')) && trunkPort(d.SW2, gi('0/1')) },
    ],
    hints: ['A mismatch needs two sides. Look at the same command on both switches.', '"show interfaces trunk" has a native VLAN column.', 'On SW2 Gi0/1: "switchport trunk native vlan 99".'],
  },
  {
    id: 'fix-bundle',
    title: 'The bundle that won’t form',
    icon: '',
    difficulty: 3,
    summary: 'Two cables between switches never become one.',
    scenario: 'SW1 and SW2 should bundle Gi0/1 and Gi0/2 into Port-channel 1 with LACP. SW2 is managed by another team, so change SW1 only.',
    ticket: {
      from: 'Data center',
      says: 'We configured the bundle on both switches, but it never comes up. Spanning tree is blocking one of the cables.',
      cause: 'Both sides were set to passive. Passive waits for the other side to speak first, so nobody ever did. LACP needs at least one side set to active.',
    },
    devices: [
      { name: 'SW1', kind: 'switch', connected: [gi('0/1'), gi('0/2')], setup: [...start('SW1'), 'int range g0/1 - 2', 'channel-group 1 mode passive', 'int po1', 'switchport mode trunk', 'end'] },
      { name: 'SW2', kind: 'switch', connected: [gi('0/1'), gi('0/2')], setup: [...start('SW2'), 'int range g0/1 - 2', 'channel-group 1 mode passive', 'int po1', 'switchport mode trunk', 'end'] },
    ],
    topology: {
      nodes: [
        { id: 'SW1', label: 'SW1', kind: 'switch', x: 24, y: 50 },
        { id: 'SW2', label: 'SW2', kind: 'switch', x: 76, y: 50, note: 'Do not change' },
      ],
      links: [{ a: 'SW1', b: 'SW2', label: 'Gi0/1 + Gi0/2' }],
    },
    tasks: [
      { text: 'The bundle can form on both cables', check: (d) => [gi('0/1'), gi('0/2')].every((n) => lacp(d.SW1, n) === 'active' && iface(d.SW1, n)?.channelGroup?.id === 1) },
      { text: 'SW2 is unchanged', check: (d) => [gi('0/1'), gi('0/2')].every((n) => lacp(d.SW2, n) === 'passive') },
      { text: 'Port-channel 1 is still a trunk', check: (d) => trunkPort(d.SW1, 'Port-channel1') && trunkPort(d.SW2, 'Port-channel1') },
    ],
    hints: ['The settings look the same on both sides. That can be the problem.', 'Look at the channel-group mode in "show running-config" on both switches.', 'On SW1: "interface range g0/1 - 2", then "channel-group 1 mode active".'],
  },
];

/** True if Gi0/1 carries this VLAN (no list means every VLAN is allowed). */
function allowed(d: DeviceState, vlan: number): boolean {
  const spec = d.interfaces[gi('0/1')]?.allowedVlans;
  if (!spec) return true;
  return spec.split(',').some((part) => {
    const [a, b] = part.split('-').map(Number);
    return vlan >= a && vlan <= (b || a);
  });
}

export const isTicket = (l: Lab): l is Ticket => 'ticket' in l;
export const ticketById = (id: string) => TICKETS.find((t) => t.id === id);
/** A guided lab or a repair ticket. */
export const benchById = (id: string): Lab | undefined => LABS.find((l) => l.id === id) ?? ticketById(id);
