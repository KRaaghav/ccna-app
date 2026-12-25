// Scenario questions with computed answers. Each template describes a real
// kind of exam problem; a fixed seed fills in the addresses and names, and the
// app's own network math works out the answer, so it can't be mistyped.
// The same questions come out every time, and their ids never change.

import { pick, randInt, Rng, seeded, shuffle } from '../../lib/random';
import { eui64InterfaceId, intToIp, ipToInt, prefixToMask, subnetInfo, wildcardFromPrefix } from '../../lib/subnet';
import { Question, Topic } from '../../lib/types';

interface Made {
  question: string;
  exhibit?: string;
  right: string | string[];
  wrong: string[];
  why: string;
  /** Why a wrong choice is wrong. `i` is its place in `wrong`. */
  not: (choice: string, i: number) => string;
  difficulty?: 2 | 3;
}
interface Template {
  id: string;
  topic: Topic;
  subtopic: string;
  n: number;
  make: (rng: Rng, i: number) => Made | null;
}

const uniq = <T,>(a: T[]) => [...new Set(a)];
const pad = (s: string | number, n: number) => String(s).padEnd(n);
const net = (rng: Rng, p: number) => subnetInfo(`10.${randInt(1, 250, rng)}.${randInt(0, 255, rng)}.${randInt(1, 254, rng)}`, p);
const add = (ip: string, n: number) => intToIp(ipToInt(ip) + n);
/** A device's own MAC address: the lowest bit of the first byte is 0 (1 would mean multicast). */
const mac = (rng: Rng) => [0xfeff, 0xffff, 0xffff].map((keep) => (Math.floor(rng() * 65536) & keep).toString(16).padStart(4, '0')).join('.');
const inside = (ip: string, network: string, p: number) => subnetInfo(ip, p).network === network;

const TEMPLATES: Template[] = [
  {
    id: 'gw', topic: 1, subtopic: 'IPv4 addressing & subnetting', n: 12,
    make: (rng) => {
      const p = pick([20, 21, 22, 23, 26, 27, 28, 29], rng);
      const s = net(rng, p);
      const size = 2 ** (32 - p);
      const host = add(s.network, randInt(2, size - 3, rng));
      const gw = add(s.network, 1);
      return {
        question: 'This PC reaches its own subnet but nothing else. Which default gateway would fix it?',
        exhibit: `IPv4 Address. . . . . : ${host}\nSubnet Mask . . . . . : ${prefixToMask(p)}\nDefault Gateway . . . : (empty)`,
        right: host === gw ? add(gw, 1) : gw,
        wrong: [s.broadcast, add(s.broadcast, 2), add(s.network, -2)],
        not: (x) => (x === s.broadcast ? `${x} is this subnet’s broadcast address, so no device can use it.` : `${x} is in a different subnet, so the PC can’t reach it directly.`),
        why: `${prefixToMask(p)} is a /${p}, so the PC’s subnet is ${s.network} to ${s.broadcast}. The gateway has to be a usable address in that range. The first and last addresses are the network and broadcast addresses.`,
      };
    },
  },
  {
    id: 'vlsm', topic: 1, subtopic: 'IPv4 addressing & subnetting', n: 8,
    make: (rng) => {
      const base = `10.${randInt(1, 200, rng)}.${randInt(0, 255, rng)}.0`;
      const [a, b, c] = [pick([26, 25], rng), pick([27, 26], rng), pick([28, 29, 30], rng)];
      if (a >= b) return null;
      const hosts = (p: number) => { const max = 2 ** (32 - p) - 2; return randInt(Math.floor(max / 2) + 1, max, rng); };
      const third = add(base, 2 ** (32 - a) + 2 ** (32 - b));
      return {
        question: `${base}/24 is split in order with no gaps. LAN A needs ${hosts(a)} hosts, LAN B needs ${hosts(b)} and LAN C needs ${hosts(c)}. Each gets the smallest subnet that fits. Which subnet does LAN C get?`,
        right: `${third}/${c}`,
        wrong: [`${third}/${c - 1}`, `${add(base, 2 ** (32 - a))}/${c}`, `${add(third, 2 ** (32 - c))}/${c}`, `${third}/${c === 30 ? 28 : c + 1}`],
        not: (x) => (x === `${third}/${c - 1}` ? `This starts in the right place, but a /${c - 1} is bigger than LAN C needs.` : x === `${add(base, 2 ** (32 - a))}/${c}` ? 'LAN B already uses that address.' : x.startsWith(`${third}/`) ? 'Check the size against the number of hosts LAN C needs.' : `This leaves a gap. The first free address is ${third}.`),
        why: `LAN A takes a /${a} (${2 ** (32 - a)} addresses) and LAN B a /${b} (${2 ** (32 - b)}), so the next free address is ${third}. LAN C fits in a /${c}, which has ${2 ** (32 - c) - 2} usable addresses.`,
      };
    },
  },
  {
    id: 'overlap', topic: 1, subtopic: 'IPv4 addressing & subnetting', n: 8,
    make: (rng) => {
      const [x, y] = [randInt(16, 31, rng), randInt(0, 15, rng) * 16];
      const rows = [
        { i: 'Gi0/0', ip: `172.${x}.${y + 1}.1`, p: 24 },
        { i: 'Gi0/1', ip: `172.${x}.${y + 4}.1`, p: 22 },
        { i: 'Gi0/2', ip: `172.${x}.${y + 2}.129`, p: 25 },
        { i: 'Gi0/3', ip: `172.${x}.${y + 9}.1`, p: 24 },
      ];
      const hit = pick(rows, rng);
      const s = subnetInfo(hit.ip, hit.p);
      const drawn = add(s.network, randInt(5, 2 ** (32 - hit.p) - 6, rng));
      // It has to be usable in its own /28, or a router would refuse it as a bad mask instead.
      const part = ipToInt(drawn) % 16;
      const fresh = add(drawn, part === 0 ? 2 : part === 15 ? -1 : 0);
      if (rows.filter((r) => inside(fresh, subnetInfo(r.ip, r.p).network, r.p)).length !== 1 || fresh === hit.ip) return null;
      return {
        question: `You enter "ip address ${fresh} 255.255.255.240" on Gi0/4, and the router says it overlaps with another interface. Which one?`,
        exhibit: `Interface   IP address         Mask\n${rows.map((r) => `${pad(r.i, 12)}${pad(r.ip, 19)}${prefixToMask(r.p)}`).join('\n')}`,
        right: hit.i,
        wrong: rows.filter((r) => r !== hit).map((r) => r.i),
        not: (x) => { const r = rows.find((q) => q.i === x)!; const n = subnetInfo(r.ip, r.p); return `${x} covers ${n.network} to ${n.broadcast}, and ${fresh} is outside that.`; },
        why: `${hit.i} is a /${hit.p}, which covers ${s.network} to ${s.broadcast}. ${fresh} is inside that range. Two interfaces on one router can’t share address space.`,
      };
    },
  },
  {
    id: 'eui', topic: 1, subtopic: 'IPv6', n: 8,
    make: (rng) => {
      const m = mac(rng);
      const hex = m.replace(/\./g, '');
      const tidy = (h: string) => `FE80::${h.match(/.{4}/g)!.map((g) => g.replace(/^0+(?=.)/, '')).join(':')}`.toUpperCase();
      const right = tidy(eui64InterfaceId(m).replace(/:/g, ''));
      const flip = (parseInt(hex.slice(0, 2), 16) ^ 2).toString(16).padStart(2, '0');
      return {
        question: `An interface with MAC address ${m} builds its link-local address with EUI-64. What is the address?`,
        right,
        wrong: [tidy(`${hex.slice(0, 6)}fffe${hex.slice(6)}`), tidy(`${flip}${hex.slice(2)}fffe`), tidy(`fffe${flip}${hex.slice(2)}`)],
        not: (_, i) => ['This forgets to flip the seventh bit of the first byte.', 'FFFE goes in the middle of the MAC address, not at the end.', 'FFFE goes in the middle of the MAC address, not at the start.'][i],
        why: 'EUI-64 splits the MAC address in half, puts FFFE in the middle and flips the seventh bit of the first byte. Leading zeros in each group are dropped.',
      };
    },
  },
  {
    id: 'macs', topic: 1, subtopic: 'Switching concepts', n: 8,
    make: (rng, i) => {
      const ports = shuffle(['Fa0/1', 'Fa0/2', 'Fa0/3', 'Fa0/4'], rng);
      const macs = ports.map(() => mac(rng));
      const vlan = randInt(2, 40, rng) * 5;
      const kind = i % 4;
      const dst = kind === 0 ? macs[1] : kind === 1 ? macs[0] : kind === 2 ? mac(rng) : 'ffff.ffff.ffff';
      const only = `It sends it out of ${ports[1]} only`;
      const drop = 'It drops it';
      const flood = `It sends it out of every VLAN ${vlan} port except ${ports[0]}`;
      const right = kind === 0 ? only : kind === 1 ? drop : flood;
      return {
        question: `A frame arrives on ${ports[0]} from a device behind a small hub. Its destination is ${dst}. What does the switch do?`,
        exhibit: `Vlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n${macs.map((m, k) => `${pad(vlan, 8)}${pad(m, 18)}DYNAMIC     ${ports[k]}`).join('\n')}`,
        right,
        wrong: [only, drop, flood, `It sends it out of every port, including ${ports[0]}`].filter((x) => x !== right),
        not: (x) => (x === only ? (kind === 1 ? `The table puts ${dst} on ${ports[0]}, not ${ports[1]}.` : kind === 2 ? `${dst} isn’t in the table, so the switch has no single port to pick.` : 'A broadcast is for every device in the VLAN, not one.') : x === drop ? 'A switch drops a frame like this only when the destination is on the port it came in on.' : x === flood ? 'Flooding is for broadcasts and for addresses missing from the table. This address is in the table.' : 'A switch never sends a frame back out of the port it came in on.'),
        why: kind === 0 ? `The table lists ${dst} on ${ports[1]}, so the frame goes there and nowhere else.` : kind === 1 ? `${dst} is on ${ports[0]}, the same port the frame came in on. The device already heard it, so the switch filters the frame.` : kind === 2 ? `${dst} isn’t in the table. Unknown destinations are flooded to every other port in the VLAN.` : 'ffff.ffff.ffff is the broadcast address. Broadcasts go to every other port in the VLAN.',
        difficulty: 2,
      };
    },
  },
  {
    id: 'v6net', topic: 1, subtopic: 'IPv6', n: 8,
    make: (rng) => {
      const step = pick([4, 8, 16, 32], rng);
      const p = 64 - Math.log2(step);
      const start = randInt(1, 200 / step, rng) * step;
      const h = (n: number) => n.toString(16);
      const at = (n: number) => `2001:db8:${site}:${h(n)}::${h(randInt(10, 4000, rng))}`;
      const site = h(randInt(16, 4000, rng));
      return {
        question: `Which address is inside 2001:db8:${site}:${h(start)}::/${p}?`,
        right: at(start + step - 1),
        wrong: [at(start + step), at(start - 1), at(start * 16)],
        not: (_, i) => [`This is one past the end. The prefix stops at ${h(start + step - 1)}.`, `This is just before the start, ${h(start)}.`, `The digits look alike, but ${h(start * 16)} is a much bigger number than ${h(start)}.`][i],
        why: `A /${p} leaves ${64 - p} bits for subnets, so it covers ${step} /64 networks: ${h(start)} to ${h(start + step - 1)} in the fourth group. Count in hexadecimal.`,
      };
    },
  },
  {
    id: 'root', topic: 2, subtopic: 'Spanning Tree', n: 12,
    make: (rng, i) => {
      const vlan = randInt(1, 40, rng) * 10;
      const low = pick([4096, 24576, 28672], rng);
      const rows = shuffle([low, low, 32768, 32768], rng).map((p, k) => ({ name: `SW${k + 1}`, p: p + vlan, m: mac(rng) }));
      const rank = [...rows].sort((a, b) => a.p - b.p || (a.m < b.m ? -1 : 1));
      const fail = i % 2 === 1;
      const win = rank[fail ? 1 : 0];
      return {
        question: fail ? `The root bridge for VLAN ${vlan} loses power. Which switch becomes the new root?` : `Which switch is the root bridge for VLAN ${vlan}?`,
        exhibit: `Switch   Priority   MAC address\n${rows.map((r) => `${pad(r.name, 9)}${pad(r.p, 11)}${r.m}`).join('\n')}`,
        right: win.name,
        wrong: rows.filter((r) => r !== win).map((r) => r.name),
        not: (x) => { const r = rows.find((q) => q.name === x)!; return fail && r === rank[0] ? 'This is the switch that lost power.' : r.p > win.p ? `Its priority, ${r.p}, is higher than ${win.name}’s ${win.p}. The lowest wins.` : `It ties with ${win.name} on priority, but its MAC address is higher.`; },
        why: `The lowest priority wins, and a tie goes to the lowest MAC address. The order here is ${rank.map((r) => r.name).join(', ')}.${fail ? ` ${rank[0].name} was the root, so ${win.name} is next.` : ''}`,
      };
    },
  },
  {
    id: 'rport', topic: 2, subtopic: 'Spanning Tree', n: 12,
    make: (rng) => {
      const COST: Record<string, number> = { '100 Mbps': 19, '1 Gbps': 4, '10 Gbps': 2 };
      const speeds = Object.keys(COST);
      const paths = [
        { port: 'Gi0/1', hops: [pick(speeds, rng)] },
        { port: 'Gi0/2', hops: [pick(speeds, rng), pick(speeds, rng)] },
        { port: 'Gi0/3', hops: [pick(speeds, rng), pick(speeds, rng)] },
        { port: 'Gi0/4', hops: [pick(speeds, rng), pick(speeds, rng), pick(speeds, rng)] },
      ].map((p) => ({ ...p, cost: p.hops.reduce((s, h) => s + COST[h], 0) }));
      const best = [...paths].sort((a, b) => a.cost - b.cost);
      if (best[0].cost === best[1].cost || best[0].port === 'Gi0/1') return null;
      return {
        question: 'SW4 has four ways to reach the root bridge. Which is its root port, and what is the path cost?',
        exhibit: `Port    Links on the way to the root\n${paths.map((p) => `${pad(p.port, 8)}${p.hops.join(' > ')}`).join('\n')}`,
        right: `${best[0].port}, cost ${best[0].cost}`,
        wrong: best.slice(1).map((p) => `${p.port}, cost ${p.cost}`),
        not: (_, i) => `${best[i + 1].port} adds up to ${best[i + 1].cost}, which is more than ${best[0].cost}.`,
        why: `The root port has the lowest total cost, not the fewest hops. The costs are 19 for 100 Mbps, 4 for 1 Gbps and 2 for 10 Gbps, so ${best[0].port} adds up to ${best[0].cost}.`,
      };
    },
  },
  {
    id: 'trunk', topic: 2, subtopic: 'Trunking & DTP', n: 12,
    make: (rng) => {
      const v = shuffle([10, 20, 30, 40, 50, 60, 70, 80], rng);
      const sort = (a: number[]) => [...a].sort((x, y) => x - y);
      const both = sort(v.slice(0, 2));
      const a = sort([...both, v[2]]);
      const b = sort([...both, v[3], v[4]]);
      return {
        question: 'Which VLANs can pass over the trunk between SW1 and SW2? All of them exist on both switches.',
        exhibit: `SW1: switchport trunk allowed vlan ${a.join(',')}\nSW2: switchport trunk allowed vlan ${b.join(',')}`,
        right: both.join(', '),
        wrong: [a.join(', '), b.join(', '), sort(uniq([...a, ...b])).join(', ')],
        not: (_, i) => ['This is SW1’s list. SW2 doesn’t allow all of these.', 'This is SW2’s list. SW1 doesn’t allow all of these.', 'This joins the two lists. A VLAN has to be on both of them.'][i],
        why: `A VLAN has to be allowed at both ends. Only ${both.join(' and ')} are on both lists.`,
        difficulty: 2,
      };
    },
  },
  {
    id: 'lpm', topic: 3, subtopic: 'Routing table', n: 12,
    make: (rng) => {
      const dst = `10.${randInt(1, 250, rng)}.${randInt(1, 250, rng)}.${randInt(2, 250, rng)}`;
      const fit = [16, pick([19, 20, 21], rng), pick([24, 25, 26], rng)].slice(0, randInt(2, 3, rng));
      const near = [subnetInfo(add(subnetInfo(dst, 24).network, 256), 24), subnetInfo(add(subnetInfo(dst, 27).broadcast, 1), 27)];
      const rows = shuffle([...fit.map((p) => ({ n: subnetInfo(dst, p).network, p })), { n: near[0].network, p: 24 }, { n: near[1].network, p: 27 }], rng).map((r, k) => ({ ...r, via: `172.16.${k + 1}.2` }));
      const match = rows.filter((r) => inside(dst, r.n, r.p)).sort((x, y) => y.p - x.p);
      const def = '172.16.9.2';
      return {
        question: `Where does R1 send a packet for ${dst}?`,
        exhibit: `S*    0.0.0.0/0 [1/0] via ${def}\n${rows.map((r) => `O     ${r.n}/${r.p} [110/${randInt(2, 40, rng)}] via ${r.via}`).join('\n')}`,
        right: match[0].via,
        wrong: uniq([rows.find((r) => r.p === 27)!.via, match[1].via, def, rows.find((r) => r.p === 24 && r.n === near[0].network)!.via]).filter((x) => x !== match[0].via),
        not: (x) => { const r = rows.find((q) => q.via === x); return !r ? 'This is the default route. It’s only used when nothing else matches.' : inside(dst, r.n, r.p) ? `${r.n}/${r.p} does match, but ${match[0].n}/${match[0].p} is more specific.` : `${r.n}/${r.p} doesn’t include ${dst}.`; },
        why: `${dst} matches ${match.map((r) => `${r.n}/${r.p}`).join(', ').replace(/, ([^,]*)$/, ' and $1')}. The longest prefix wins, so the packet goes to ${match[0].via}. The default route is used only when nothing else matches.`,
      };
    },
  },
  {
    id: 'ad', topic: 3, subtopic: 'Routing table', n: 8,
    make: (rng, i) => {
      const s = net(rng, 24);
      const fl = pick([95, 115, 130], rng);
      const all = shuffle([{ k: 'OSPF', d: 110, m: randInt(2, 60, rng) }, { k: 'EIGRP', d: 90, m: randInt(2000, 90000, rng) }, { k: 'RIP', d: 120, m: randInt(1, 5, rng) }, { k: 'Static', d: fl, m: 0 }], rng);
      const rank = [...all].sort((a, b) => a.d - b.d);
      const second = i % 2 === 1;
      const win = rank[second ? 1 : 0];
      const say = (r: (typeof all)[number]) => `The ${r.k === 'Static' ? 'static' : r.k} route`;
      return {
        question: second ? `R1 learns ${s.network}/24 from all four sources. The best one disappears. Which route is used next?` : `R1 learns ${s.network}/24 from all four sources. Which route goes in the routing table?`,
        exhibit: `Source    Distance   Metric\n${all.map((r) => `${pad(r.k, 10)}${pad(r.d, 11)}${r.m}`).join('\n')}`,
        right: say(win),
        wrong: all.filter((r) => r !== win).map(say),
        not: (x) => { const r = all.find((q) => say(q) === x)!; return r.d < win.d ? 'This is the route that disappeared.' : `Its distance is ${r.d}, and ${win.k}’s is ${win.d}. The lowest wins, whatever the metric is.`; },
        why: `For the same prefix, the lowest administrative distance wins. The order is ${rank.map((r) => `${r.k} (${r.d})`).join(', ')}. Metrics are only compared inside one protocol.`,
        difficulty: second ? 3 : 2,
      };
    },
  },
  {
    id: 'cost', topic: 3, subtopic: 'OSPFv2', n: 12,
    make: (rng) => {
      const COST: Record<string, number> = { '100 Mbps': 1000, '1 Gbps': 100, '10 Gbps': 10 };
      const sp = Object.keys(COST);
      const lan = pick(['1 Gbps', '10 Gbps'], rng);
      const ways = [
        { t: 'R1 to R4', l: [pick(sp, rng)] },
        { t: 'R1 to R2 to R4', l: [pick(sp, rng), pick(sp, rng)] },
        { t: 'R1 to R3 to R4', l: [pick(sp, rng), pick(sp, rng)] },
      ].map((w) => ({ ...w, c: w.l.reduce((s, x) => s + COST[x], 0) + COST[lan] }));
      const best = [...ways].sort((a, b) => a.c - b.c);
      if (new Set(ways.map((w) => w.c)).size < 3) return null;
      return {
        question: 'Every router uses "auto-cost reference-bandwidth 100000". What is R1’s OSPF cost to the LAN behind R4?',
        exhibit: `${ways.map((w) => `${pad(w.t, 18)}${w.l.join(', ')}`).join('\n')}\n${pad('R4 LAN port', 18)}${lan}`,
        right: String(best[0].c),
        wrong: uniq([best[0].c - COST[lan], best[1].c, best[2].c, best[0].c + 1]).map(String).filter((x) => x !== String(best[0].c)),
        not: (x) => { const w = best.slice(1).find((q) => String(q.c) === x); return x === String(best[0].c - COST[lan]) ? 'This leaves out R4’s LAN port. The last port counts too.' : w ? `This is the cost of going ${w.t}, which isn’t the cheapest way.` : 'Close, but add the ports again.'; },
        why: `Cost is 100,000 divided by the speed in Mbps: 1000 for 100 Mbps, 100 for 1 Gbps and 10 for 10 Gbps. The best way is ${best[0].t}. Add every outgoing port, including R4’s LAN port, to get ${best[0].c}.`,
      };
    },
  },
  {
    id: 'dr', topic: 3, subtopic: 'OSPFv2', n: 8,
    make: (rng, i) => {
      const pr = shuffle([0, 1, 1, pick([1, 50, 100], rng)], rng);
      const ids = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
      const rows = pr.map((p, k) => ({ n: `R${k + 1}`, p, id: ids[k] }));
      const rank = rows.filter((r) => r.p > 0).sort((a, b) => b.p - a.p || b.id - a.id);
      const bdr = i % 2 === 1;
      const win = rank[bdr ? 1 : 0];
      return {
        question: `Four OSPF routers on one LAN start at the same time. Which becomes the ${bdr ? 'backup designated router (BDR)' : 'designated router (DR)'}?`,
        exhibit: `Router   Priority   Router ID\n${rows.map((r) => `${pad(r.n, 9)}${pad(r.p, 11)}${[r.id, r.id, r.id, r.id].join('.')}`).join('\n')}`,
        right: win.n,
        wrong: rows.filter((r) => r !== win).map((r) => r.n),
        not: (x) => { const r = rows.find((q) => q.n === x)!; return r.p === 0 ? 'Its priority is 0, so it can never be chosen.' : bdr && r === rank[0] ? 'It becomes the DR, not the BDR.' : r.p < win.p ? `Its priority, ${r.p}, is lower than ${win.n}’s ${win.p}.` : `It ties with ${win.n} on priority, but its router ID is lower.`; },
        why: `The highest priority wins, then the highest router ID. Priority 0 can never be chosen. The order is ${rank.map((r) => r.n).join(', ')}.`,
      };
    },
  },
  {
    id: 'rid', topic: 3, subtopic: 'OSPFv2', n: 8,
    make: (rng, i) => {
      const o = () => randInt(1, 200, rng);
      const loops = i % 4 !== 3;
      const rows = [
        { n: 'GigabitEthernet0/0', ip: `192.168.${o()}.1`, up: true },
        { n: 'GigabitEthernet0/1', ip: `172.16.${o()}.1`, up: true },
        { n: 'Loopback0', ip: `10.${o()}.0.1`, up: loops },
        { n: 'Loopback1', ip: `10.${o()}.0.2`, up: loops && i % 2 === 0 },
      ];
      const pool = rows.filter((r) => r.up && r.n.startsWith('Loop') === loops);
      const win = [...pool].sort((a, b) => ipToInt(b.ip) - ipToInt(a.ip))[0];
      return {
        question: 'OSPF starts on R1 with no "router-id" command. Which router ID does it choose?',
        exhibit: `Interface            IP address       Status\n${rows.map((r) => `${pad(r.n, 21)}${pad(r.ip, 17)}${r.up ? 'up' : 'administratively down'}`).join('\n')}`,
        right: win.ip,
        wrong: rows.filter((r) => r !== win).map((r) => r.ip),
        not: (x) => { const r = rows.find((q) => q.ip === x)!; return !r.up ? 'That interface is turned off, so OSPF ignores it.' : loops && !r.n.startsWith('Loop') ? 'This is on a physical interface. Those only count when no loopback is up.' : `${win.ip} is a higher address.`; },
        why: loops ? 'Without a router-id command, OSPF takes the highest address on a loopback that is up. Physical interfaces only count when no loopback is up.' : 'Both loopbacks are down, so OSPF falls back to the highest address on a physical interface that is up.',
      };
    },
  },
  {
    id: 'wild', topic: 3, subtopic: 'OSPFv2', n: 8,
    make: (rng) => {
      const [a, b] = [randInt(1, 200, rng), randInt(1, 14, rng) * 16];
      const p = pick([21, 22, 23], rng);
      const size = 2 ** (24 - p);
      const start = `10.${a}.${b}.0`;
      const rows = shuffle([b, b + size - 1, b + size, b - 1], rng).map((x, k) => ({ i: `Gi0/${k}`, ip: `10.${a}.${x}.1`, x }));
      const on = rows.filter((r) => inside(r.ip, start, p));
      return {
        question: `R1 has "network ${start} ${wildcardFromPrefix(p)} area 0" under OSPF. Which TWO interfaces run OSPF?`,
        exhibit: `Interface   IP address\n${rows.map((r) => `${pad(r.i, 12)}${r.ip}`).join('\n')}`,
        right: on.map((r) => r.i),
        wrong: rows.filter((r) => !on.includes(r)).map((r) => r.i),
        not: (x) => `${x} is ${rows.find((q) => q.i === x)!.ip}, which is outside ${start} to ${subnetInfo(start, p).broadcast}.`,
        why: `The wildcard ${wildcardFromPrefix(p)} matches ${start} to ${subnetInfo(start, p).broadcast}. OSPF runs on every interface whose address is in that range.`,
      };
    },
  },
  {
    id: 'hsrp', topic: 3, subtopic: 'First hop redundancy', n: 8,
    make: (rng, i) => {
      const lo = randInt(10, 19, rng) * 5 + 50;
      const hi = lo + 5;
      const kind = i % 4;
      const pre1 = kind !== 1;
      const pre2 = kind !== 3;
      const track = kind >= 2;
      const opts = ['R1, because it has the higher priority and preempt is on', 'R2, because R1 doesn’t have preempt', 'R2, because its priority is now higher and preempt is on', 'R1, because R2 doesn’t have preempt'];
      return {
        question: track ? 'R1 is active. Then its WAN port, Gi0/1, goes down while both LAN ports stay up. Which router is active?' : 'R1 fails, R2 takes over, and then R1 comes back. Which router is active once everything settles?',
        exhibit: `R1\n standby 1 priority ${hi}\n${pre1 ? ' standby 1 preempt\n' : ''}${track ? ' standby 1 track Gi0/1 decrement 10\n' : ''}R2\n standby 1 priority ${lo}${pre2 ? '\n standby 1 preempt' : ''}`,
        right: opts[kind],
        wrong: opts.filter((_, k) => k !== kind),
        not: (x) => (x.slice(0, 2) === opts[kind].slice(0, 2) ? `Right router, wrong reason. ${['R2 does have preempt.', 'R2’s priority is still lower than R1’s.', 'R1 does have preempt.', 'R1’s priority is now the lower one.'][kind]}` : ['R1 has preempt and the higher priority, so it takes over again.', 'R1 has the higher priority, but without preempt it has to wait.', 'Tracking dropped R1 below R2, and R2 has preempt.', 'R2 has no preempt, so it can’t take over while R1 still answers.'][kind]),
        why: ['R1 returns with the higher priority, and preempt lets it take the active role back.', 'A higher priority isn’t enough. Without preempt, R1 waits until R2 fails.', `Tracking lowers R1 from ${hi} to ${hi - 10}, which is below R2’s ${lo}. R2 has preempt, so it takes over.`, `R1 drops to ${hi - 10}, below R2’s ${lo}, but R2 has no preempt, so it doesn’t take over while R1 is still answering.`][kind],
      };
    },
  },
  {
    id: 'lease', topic: 4, subtopic: 'DHCP & DNS', n: 8,
    make: (rng) => {
      const n = `192.168.${randInt(2, 250, rng)}`;
      const a = randInt(5, 20, rng);
      const b = a + randInt(5, 30, rng);
      return {
        question: 'No addresses are in use yet. Which address does the first client get?',
        exhibit: `ip dhcp excluded-address ${n}.1 ${n}.${a}\nip dhcp excluded-address ${n}.${a + 1} ${n}.${b}\nip dhcp excluded-address ${n}.200 ${n}.254\n!\nip dhcp pool LAN\n network ${n}.0 255.255.255.0\n default-router ${n}.1`,
        right: `${n}.${b + 1}`,
        wrong: [`${n}.${a + 1}`, `${n}.2`, `${n}.${b}`],
        not: (_, i) => ['The second line starts here, so this address is held back too.', 'The first line holds this one back.', 'This is the last address the second line holds back.'][i],
        why: `The first two lines together hold back .1 to .${b}. IOS hands out the lowest free address, so the first client gets .${b + 1}.`,
        difficulty: 2,
      };
    },
  },
  {
    id: 'sev', topic: 4, subtopic: 'SNMP & Syslog', n: 8,
    make: (rng, i) => {
      const NAMES = ['emergencies', 'alerts', 'critical', 'errors', 'warnings', 'notifications', 'informational', 'debugging'];
      const MSG = ['', '%SYS-1-ALERT: Fan tray removed', '%ENVMON-2-HOT: Temperature is critical', '%LINK-3-UPDOWN: Interface Gi0/1, changed state to down', '%SPANTREE-4-LOOP: Possible loop on Gi0/2', '%SYS-5-CONFIG_I: Configured from console', '%SEC-6-IPACCESSLOGP: list 101 denied tcp', '%OSPF-7-DEBUG: hello received'];
      const level = 1 + (i % 4);
      const ok = randInt(1, level, rng);
      return {
        question: `A router has "logging trap ${i < 4 ? NAMES[level] : level}". Which message reaches the syslog server?`,
        right: MSG[ok],
        wrong: MSG.slice(level + 1),
        not: (x) => { const n = Number(/-(\d)-/.exec(x)![1]); return `This is level ${n}, which is less serious than level ${level}, so it isn’t sent.`; },
        why: `${NAMES[level][0].toUpperCase()}${NAMES[level].slice(1)} is level ${level}. The router sends that level and everything more serious, which means lower numbers. The digit in each message is its level.`,
      };
    },
  },
  {
    id: 'pat', topic: 4, subtopic: 'NAT', n: 8,
    make: (rng) => {
      const pub = `203.0.113.${randInt(2, 250, rng)}`;
      const web = `198.51.100.${randInt(2, 250, rng)}`;
      const hosts = shuffle([11, 24, 37, 52, 68], rng).slice(0, 4).map((h) => `192.168.8.${h}`);
      const ports = shuffle([1024, 1025, 40211, 51514, 52007, 60100], rng);
      const rows = hosts.map((h, k) => ({ h, g: ports[k], l: k === 1 ? ports[0] : ports[k] }));
      const t = rows[randInt(0, 3, rng)];
      return {
        question: `The web server at ${web} replies to ${pub}, port ${t.g}. Which inside host gets the reply?`,
        exhibit: `Pro  Inside global          Inside local           Outside global\n${rows.map((r) => `tcp  ${pad(`${pub}:${r.g}`, 23)}${pad(`${r.h}:${r.l}`, 23)}${web}:443`).join('\n')}`,
        right: t.h,
        wrong: hosts.filter((h) => h !== t.h),
        not: (x) => { const r = rows.find((q) => q.h === x)!; return r.l === t.g ? `Its own port is ${r.l}, but the router changed it to ${r.g}. Replies are matched on the inside global column.` : `This host’s inside global port is ${r.g}, not ${t.g}.`; },
        why: `Everyone shares ${pub}, so the port tells them apart. Port ${t.g} in the inside global column belongs to ${t.h}.`,
        difficulty: 2,
      };
    },
  },
  {
    id: 'acl', topic: 5, subtopic: 'ACLs', n: 12,
    make: (rng) => {
      const n = `10.${randInt(1, 250, rng)}.${randInt(1, 250, rng)}`;
      const h = randInt(10, 120, rng);
      const src = `${n}.${pick([h, h, randInt(130, 250, rng), randInt(2, 9, rng)], rng)}`;
      const port = pick([22, 443, 80, 53], rng);
      const open = rng() < 0.5;
      const lines = [
        { s: 10, a: 'deny', t: `tcp host ${n}.${h} any eq 22`, m: src === `${n}.${h}` && port === 22 },
        { s: 20, a: 'permit', t: `tcp ${n}.0 0.0.0.127 any eq 443`, m: inside(src, `${n}.0`, 25) && port === 443 },
        { s: 30, a: 'deny', t: `ip ${n}.128 0.0.0.127 any`, m: inside(src, `${n}.128`, 25) },
        { s: 40, a: 'permit', t: `tcp ${n}.0 0.0.0.255 any eq ${port === 80 ? 80 : 22}`, m: port === (port === 80 ? 80 : 22) },
        ...(open ? [{ s: 50, a: 'permit', t: 'udp any any', m: false }] : []),
      ];
      const hit = lines.find((l) => l.m);
      const say = (l: (typeof lines)[number]) => `${l.a === 'permit' ? 'Permitted' : 'Denied'} by line ${l.s}`;
      const hidden = 'Denied by the hidden deny at the end';
      const right = hit ? say(hit) : hidden;
      return {
        question: `${src} opens a TCP connection to port ${port} on a server. What does this list do with it?`,
        exhibit: `ip access-list extended USERS-IN\n${lines.map((l) => ` ${l.s} ${l.a} ${l.t}`).join('\n')}`,
        right,
        wrong: shuffle([...lines.map(say), hidden].filter((x) => x !== right), rng).slice(0, 3),
        not: (x) => { const l = lines.find((q) => say(q) === x); return !l ? 'A line higher up already matches, so the check never gets to the end.' : l.m ? `Line ${l.s} would match, but line ${hit!.s} comes first.` : `Line ${l.s} doesn’t match this source, port and protocol.`; },
        why: hit ? `Lines are checked from the top, and the first match decides. Line ${hit.s} is the first to match this source and port, so nothing below it is read.` : 'No line matches this source, protocol and port. Every access list ends with a hidden line that denies everything.',
      };
    },
  },
  {
    id: 'range', topic: 5, subtopic: 'ACLs', n: 12,
    make: (rng) => {
      const p = pick([19, 20, 21, 22, 27, 28], rng);
      const s = subnetInfo(`172.${randInt(16, 31, rng)}.${randInt(0, 255, rng)}.${randInt(0, 255, rng)}`, p);
      const w = wildcardFromPrefix;
      return {
        question: `Which line permits exactly the addresses ${s.network} to ${s.broadcast}?`,
        right: `access-list 15 permit ${s.network} ${w(p)}`,
        wrong: [`access-list 15 permit ${s.network} ${w(p + 1)}`, `access-list 15 permit ${s.network} ${w(p - 1)}`, `access-list 15 permit ${s.network} ${prefixToMask(p)}`],
        not: (_, i) => ['This covers only half of the range.', 'This covers twice as many addresses as you were asked for.', 'This is a subnet mask. Access lists use a wildcard mask.'][i],
        why: `The range has ${2 ** (32 - p)} addresses, which is a /${p}. Its mask is ${prefixToMask(p)}, and the wildcard is that mask subtracted from 255.255.255.255: ${w(p)}.`,
      };
    },
  },
  {
    id: 'json', topic: 6, subtopic: 'JSON & data formats', n: 12,
    make: (rng) => {
      const v = shuffle([10, 20, 30, 40, 50, 60, 70, 80, 90], rng);
      const ifs = [0, 1, 2].map((k) => ({ name: `Gi0/${k + 1}`, vlans: v.slice(k * 3, k * 3 + 3) }));
      const [a, b] = [randInt(0, 2, rng), randInt(0, 2, rng)];
      const right = ifs[a].vlans[b];
      const near = [ifs[a].vlans[(b + 2) % 3], ifs[(a + 2) % 3].vlans[b], ifs[b].vlans[a], ifs[a].vlans[(b + 1) % 3], ifs[(a + 1) % 3].vlans[b]];
      return {
        question: `A Python script loads this JSON into "data". What is data["interfaces"][${a}]["vlans"][${b}]?`,
        exhibit: `{\n  "hostname": "SW${randInt(1, 40, rng)}",\n  "interfaces": [\n${ifs.map((x) => `    {"name": "${x.name}", "vlans": [${x.vlans.join(', ')}]}`).join(',\n')}\n  ]\n}`,
        right: String(right),
        wrong: uniq(near).filter((x) => x !== right).slice(0, 3).map(String),
        not: (x) => { const f = ifs.findIndex((q) => q.vlans.includes(Number(x))); return `This is item ${ifs[f].vlans.indexOf(Number(x))} in ${ifs[f].name}’s list. ${f === a ? 'Lists count from 0, not 1.' : `Item ${a} in "interfaces" is ${ifs[a].name}.`}`; },
        why: `Lists count from 0. Item ${a} in "interfaces" is ${ifs[a].name}, and item ${b} in its "vlans" list is ${right}.`,
        difficulty: 2,
      };
    },
  },
  {
    id: 'loop', topic: 6, subtopic: 'JSON & data formats', n: 8,
    make: (rng, i) => {
      const count = i % 2 === 0;
      const rows = shuffle([1, 2, 3, 4], rng).map((k) => ({ n: `SW${k}`, up: rng() < 0.5, v: randInt(1, 9, rng) * 10 }));
      const on = rows.filter((r) => r.up);
      if (on.length < 2 || on.length > 3) return null;
      const sum = (a: typeof rows) => (count ? a.length : a.reduce((s, r) => s + r.v, 0));
      const right = sum(on);
      const wrong = uniq([sum(rows.filter((r) => !r.up)), sum(rows), sum(on.slice(1)), sum(on.slice(0, 1)), right + 1]).filter((x) => x !== right).map(String);
      return {
        question: 'What does this Python script print?',
        exhibit: `devices = [\n${rows.map((r) => `  {"name": "${r.n}", "up": ${r.up ? 'True' : 'False'}, "ports": ${r.v}}`).join(',\n')}\n]\ntotal = 0\nfor d in devices:\n    if d["up"]:\n        total = total + ${count ? '1' : 'd["ports"]'}\nprint(total)`,
        right: String(right),
        wrong,
        not: (x) => (Number(x) === sum(rows) ? 'This counts every device, even the ones that are down.' : Number(x) === sum(rows.filter((r) => !r.up)) ? 'This counts the devices where "up" is False.' : 'Go through the list again, one device at a time, and add only when "up" is True.'),
        why: `The loop looks at each device and only adds when "up" is True. That is ${on.map((r) => r.n).join(', ')}, so it prints ${right}.`,
      };
    },
  },
  {
    id: 'local', topic: 1, subtopic: 'IPv4 addressing & subnetting', n: 14,
    make: (rng) => {
      const p = pick([25, 26, 27, 28, 21, 22], rng);
      const s = net(rng, p);
      const size = 2 ** (32 - p);
      const me = add(s.network, randInt(2, size - 3, rng));
      const near = add(s.network, randInt(2, size - 3, rng));
      if (near === me) return null;
      return {
        question: `A PC has the address ${me}/${p}. Which destination can it reach without using its default gateway?`,
        right: near,
        wrong: [add(s.broadcast, randInt(2, 9, rng)), add(s.network, -randInt(2, 9, rng)), add(s.broadcast, size + 3)],
        not: (x) => `${x} is outside ${s.network} to ${s.broadcast}, so the PC has to use its gateway.`,
        why: `The PC’s subnet is ${s.network} to ${s.broadcast}. ${near} is inside it, so the PC sends straight to that device. Everything else goes to the gateway.`,
        difficulty: 2,
      };
    },
  },
  {
    id: 'cut', topic: 1, subtopic: 'IPv4 addressing & subnetting', n: 10,
    make: (rng) => {
      const base = pick([20, 22, 23, 24], rng);
      const extra = randInt(2, 4, rng);
      const p = base + extra;
      const s = net(rng, base);
      const size = 2 ** (32 - p);
      const k = randInt(2, 2 ** extra - 1, rng);
      const right = add(s.network, (k - 1) * size);
      const ends = ['th', 'st', 'nd', 'rd'];
      const nth = `${k}${k > 3 && k < 21 ? 'th' : (ends[k % 10] ?? 'th')}`;
      return {
        question: `${s.network}/${base} is divided into /${p} subnets. What is the network address of the ${nth} subnet, counting from the first?`,
        right,
        wrong: [add(s.network, k * size), add(right, size / 2), add(s.network, (k - 2) * size)],
        not: (_, i) => ['This is one subnet too far. The first subnet starts at the beginning, not one step in.', 'This is halfway through a subnet, not at the start of one.', 'This is one subnet too early.'][i],
        why: `A /${p} has ${size} addresses. The first subnet starts at ${s.network}, so the ${nth} starts ${k - 1} x ${size} addresses later, at ${right}.`,
      };
    },
  },
  {
    id: 'ifs', topic: 1, subtopic: 'Topologies & cabling', n: 12,
    make: (rng, i) => {
      const KINDS = [
        { s: 'administratively down', p: 'down', a: 'It was turned off with the "shutdown" command', w: 'The status "administratively down" means someone shut the interface. Enter "no shutdown" to turn it on.' },
        { s: 'down', p: 'down', a: 'It has no working signal, such as an unplugged cable', w: 'Down/down is a Layer 1 problem: a missing cable, a faulty one, or a device that is off at the other end.' },
        { s: 'up', p: 'down', a: 'The signal is fine, but Layer 2 doesn’t match at the two ends', w: 'The first word is Layer 1 and the second is Layer 2. Up/down often means different encapsulation or no keepalives.' },
        { s: 'up', p: 'up', a: 'Nothing is wrong at Layer 1 or Layer 2', w: 'Up/up means the signal and the line protocol both work. If traffic still fails, check addresses, routing and access lists.' },
      ];
      const order = shuffle(KINDS, rng);
      const at = i % 4;
      const want = KINDS[at];
      const names = ['Serial0/0/0', 'Serial0/0/1', 'Serial0/1/0', 'Serial0/1/1'];
      const row = order.indexOf(want);
      return {
        question: `What does this output tell you about ${names[row]}?`,
        exhibit: `Interface      IP-Address       Status                  Protocol\n${order.map((k, n) => `${pad(names[n], 15)}${pad(`10.${randInt(1, 200, rng)}.${n}.1`, 17)}${pad(k.s, 24)}${k.p}`).join('\n')}`,
        right: want.a,
        wrong: KINDS.filter((k) => k !== want).map((k) => k.a),
        not: (x) => { const k = KINDS.find((q) => q.a === x)!; return `That would show as ${k.s}/${k.p}. Here it’s ${want.s}/${want.p}.`; },
        why: want.w,
        difficulty: 2,
      };
    },
  },
  {
    id: 'poe', topic: 1, subtopic: 'Network components', n: 8,
    make: (rng) => {
      const budget = pick([120, 180, 195, 240, 370, 740], rng);
      const [phones, cams] = [randInt(3, 10, rng), randInt(2, 5, rng)];
      const left = budget - phones * 7 - cams * 15;
      const right = Math.floor(left / 30);
      if (right < 2 || right > 14) return null;
      return {
        question: `A PoE switch can supply ${budget} W in total. It already powers ${phones} phones at 7 W each and ${cams} cameras at 15 W each. How many access points that need 30 W can you add?`,
        right: String(right),
        wrong: [right + 1, right - 1, Math.floor(budget / 30)].map(String),
        not: (x) => (Number(x) === right + 1 ? `${right + 1} access points need ${(right + 1) * 30} W, and only ${left} W is left.` : Number(x) === right - 1 ? 'There’s enough power left for one more.' : 'This forgets the power the phones and cameras already use.'),
        why: `The phones use ${phones * 7} W and the cameras ${cams * 15} W, which leaves ${left} W. Divide by 30 W and round down to get ${right}.`,
        difficulty: 2,
      };
    },
  },
  {
    id: 'v6cut', topic: 1, subtopic: 'IPv6', n: 10,
    make: (rng) => {
      const h = () => randInt(1, 65535, rng).toString(16);
      const small = randInt(1, 15, rng).toString(16);
      const mid = `${randInt(1, 15, rng).toString(16)}0`;
      const [a, b] = [h(), h()];
      if (a.length !== 4 || b.length !== 4) return null;
      const right = `2001:db8:${a}:${mid}::${small}`;
      return {
        question: `What is the shortest correct form of 2001:0db8:${a}:00${mid}:0000:0000:0000:000${small}?`,
        right,
        wrong: [`2001:db8:${a}:${mid[0]}::${small}`, `2001:db8:${a}:${mid}:${small}`, `2001:db8::${mid}::${small}`],
        not: (_, i) => [`This drops the zero at the end of ${mid}, which changes the number.`, 'This has only five groups. It needs a double colon to stand for the missing zeros.', 'A double colon can be used only once in an address.'][i],
        why: `Leading zeros in a group can go, but zeros at the end can’t, so 00${mid} becomes ${mid}. The three groups of zeros become one double colon.`,
        difficulty: 2,
      };
    },
  },
  {
    id: 'bundle', topic: 2, subtopic: 'EtherChannel', n: 12,
    make: (rng, i) => {
      const SETS: [string, string, number][] = [
        ['active', 'passive', 0], ['active', 'active', 0], ['passive', 'passive', 3], ['desirable', 'auto', 1], ['auto', 'auto', 3], ['on', 'on', 2],
        ['on', 'active', 3], ['desirable', 'passive', 3], ['desirable', 'desirable', 1], ['on', 'desirable', 3], ['active', 'auto', 3], ['passive', 'active', 0],
      ];
      const ANS = ['A channel forms using LACP', 'A channel forms using PAgP', 'A channel forms with no negotiation', 'No working channel forms'];
      const [a, b, k] = SETS[i];
      const g = randInt(1, 20, rng);
      const why = [
        'Active and passive are LACP modes, and at least one side is active, so LACP brings the channel up.',
        'Desirable and auto are PAgP modes, and at least one side is desirable, so PAgP brings the channel up.',
        'With "on" at both ends, the links are bundled without any protocol.',
        a === b ? `Both sides are ${a}, so each waits for the other to start and nothing happens.` : `"${a}" and "${b}" don’t belong together. LACP uses active and passive, PAgP uses desirable and auto, and "on" uses no protocol.`,
      ][k];
      return {
        question: 'Speed, duplex and VLANs match on every port. What happens on these links?',
        exhibit: `SW1\n interface range Gi0/1 - 2\n  channel-group ${g} mode ${a}\nSW2\n interface range Gi0/1 - 2\n  channel-group ${g} mode ${b}`,
        right: ANS[k],
        wrong: ANS.filter((_, n) => n !== k),
        not: (x) => ['LACP needs active or passive at both ends, and at least one active.', 'PAgP needs desirable or auto at both ends, and at least one desirable.', 'This needs "on" at both ends.', 'These two modes do work together.'][ANS.indexOf(x)],
        why,
        difficulty: 2,
      };
    },
  },
  {
    id: 'talk', topic: 2, subtopic: 'VLANs', n: 12,
    make: (rng) => {
      const vl = shuffle([10, 20, 30, 40, 50], rng).slice(0, 3);
      const v = shuffle([vl[0], vl[0], vl[1], vl[2]], rng);
      const ports = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rng).slice(0, 4).sort((a, b) => a - b);
      const pc = v.map((x, k) => ({ n: `PC${k + 1}`, v: x, p: `Fa0/${ports[k]}` }));
      const same = pc.filter((x) => x.v === vl[0]);
      const pair = (a: number, b: number) => `${pc[a].n} and ${pc[b].n}`;
      const right = `${same[0].n} and ${same[1].n}`;
      const others = [pair(0, 1), pair(0, 2), pair(0, 3), pair(1, 2), pair(1, 3), pair(2, 3)].filter((x) => x !== right);
      return {
        question: 'There is no router. All four PCs have addresses in the same subnet. Which two can ping each other?',
        exhibit: `VLAN Name             Status    Ports\n${[...vl].sort((a, b) => a - b).map((x) => `${pad(x, 5)}${pad(`VLAN00${x}`, 17)}active    ${pc.filter((c) => c.v === x).map((c) => c.p).join(', ')}`).join('\n')}\n\n${pc.map((c) => `${c.n} is on ${c.p}`).join('\n')}`,
        right,
        wrong: shuffle(others, rng).slice(0, 3),
        not: (x) => { const [f, g] = x.split(' and ').map((n) => pc.find((c) => c.n === n)!); return `${f.n} is in VLAN ${f.v} and ${g.n} is in VLAN ${g.v}.`; },
        why: `${same[0].p} and ${same[1].p} are both in VLAN ${vl[0]}. The others are in different VLANs, and frames never cross between VLANs without a router, even if the addresses match.`,
        difficulty: 2,
      };
    },
  },
  {
    id: 'prio', topic: 2, subtopic: 'Spanning Tree', n: 8,
    make: (rng) => {
      const vlan = randInt(2, 90, rng) * 10;
      const set = randInt(1, 14, rng) * 4096;
      return {
        question: `"show spanning-tree vlan ${vlan}" gives a bridge priority of ${set + vlan}. Which command was entered on the switch?`,
        right: `spanning-tree vlan ${vlan} priority ${set}`,
        wrong: [`spanning-tree vlan ${vlan} priority ${set + vlan}`, `spanning-tree vlan ${vlan} priority ${set + 4096}`, `spanning-tree vlan ${vlan} priority ${set === 4096 ? 0 : set - 4096}`],
        not: (x, i) => (i === 0 ? 'This is the number the switch shows. It adds the VLAN number itself.' : `This would show as ${Number(x.split(' ').pop()) + vlan}.`),
        why: `The switch adds the VLAN number to the priority you set. ${set + vlan} minus ${vlan} is ${set}, which is a multiple of 4096 as it has to be.`,
      };
    },
  },
  {
    id: 'float', topic: 3, subtopic: 'Static routing', n: 12,
    make: (rng, i) => {
      const s = net(rng, 24);
      const d = shuffle([1, 5, 50, 120, 150, 200], rng).slice(0, 3);
      const via = shuffle([2, 6, 10], rng).map((x, k) => ({ ip: `10.0.${k}.${x}`, d: d[k] }));
      const rank = [...via].sort((a, b) => a.d - b.d);
      const fail = i % 2 === 1;
      const win = rank[fail ? 1 : 0];
      return {
        question: fail ? `The link to ${rank[0].ip} goes down. Where does R1 now send packets for ${s.network}/24?` : `All three next hops are reachable. Where does R1 send packets for ${s.network}/24?`,
        exhibit: via.map((v) => `ip route ${s.network} 255.255.255.0 ${v.ip}${v.d === 1 ? '' : ` ${v.d}`}`).join('\n'),
        right: `To ${win.ip} only`,
        wrong: [...via.filter((v) => v !== win).map((v) => `To ${v.ip} only`), 'To all three in turn'],
        not: (x) => { const r = via.find((v) => x === `To ${v.ip} only`); return !r ? 'Routes share traffic only when their distances are equal. These are all different.' : r.d < win.d ? 'This is the link that went down.' : `Its distance is ${r.d}, and ${win.ip}’s is ${win.d}. The lowest wins.`; },
        why: `The number at the end is the administrative distance, and it is 1 when nothing is written. The lowest wins, so the order is ${rank.map((r) => `${r.ip} (${r.d})`).join(', ')}.`,
        difficulty: fail ? 3 : 2,
      };
    },
  },
  {
    id: 'sum', topic: 3, subtopic: 'Static routing', n: 10,
    make: (rng) => {
      const bits = randInt(1, 3, rng) + 1;
      const n = 2 ** bits;
      const p = 24 - bits;
      const start = randInt(0, 256 / n - 1, rng) * n;
      const o = randInt(1, 250, rng);
      const right = `10.${o}.${start}.0/${p}`;
      return {
        question: `Which single route covers 10.${o}.${start}.0/24 through 10.${o}.${start + n - 1}.0/24 and nothing else?`,
        right,
        wrong: [`10.${o}.${start}.0/${p + 1}`, `10.${o}.${start - (start % (n * 2))}.0/${p - 1}`, `10.${o}.0.0/16`],
        not: (_, i) => ['This covers only half of the networks.', 'This covers twice as many networks as you were asked for.', `This covers everything that starts with 10.${o}.`][i],
        why: `There are ${n} networks, and ${n} is 2 to the power of ${bits}, so the prefix is ${bits} bits shorter than /24. A shorter prefix would include networks you weren’t asked for.`,
      };
    },
  },
  {
    id: 'nbr', topic: 3, subtopic: 'OSPFv2', n: 14,
    make: (rng, i) => {
      const o = randInt(1, 220, rng);
      const a = { area: 0, hello: 10, dead: 40, mask: 24, id: '1.1.1.1', mtu: 1500 };
      const b = { ...a, id: '2.2.2.2' };
      const kind = i % 5;
      if (kind === 0) b.area = randInt(1, 9, rng);
      if (kind === 1) { b.hello = 5; b.dead = 20; }
      if (kind === 2) b.mask = 25;
      if (kind === 3) b.id = a.id;
      if (kind === 4) b.mtu = pick([1400, 1476, 9000], rng);
      const ANS = ['The OSPF areas are different', 'The hello and dead timers are different', 'The subnet masks are different', 'Both routers use the same router ID', 'The MTU sizes are different'];
      const WHY = ['Both ends of a link have to be in the same area.', 'Hello and dead timers have to match on both ends.', 'Neighbors on a LAN have to agree on the subnet mask.', 'Each router needs its own ID. A router ignores hellos that carry its own ID.', 'The routers see each other, but get stuck in EXSTART or EXCHANGE when they try to swap databases.'];
      const show = (n: string, h: number, r: typeof a) => `${n}  Gi0/0 is up, MTU ${r.mtu}\n    Internet Address 10.${o}.8.${h}/${r.mask}, Area ${r.area}\n    Router ID ${r.id}, Hello ${r.hello}, Dead ${r.dead}`;
      return {
        question: 'These two routers share a cable but never reach the FULL state. Why?',
        exhibit: `${show('R1', randInt(1, 40, rng), a)}\n${show('R2', randInt(41, 100, rng), b)}`,
        right: ANS[kind],
        wrong: shuffle(ANS.filter((_, k) => k !== kind), rng).slice(0, 3),
        not: (x) => (x === ANS[3] ? 'The router IDs are different, as they should be.' : 'Find that value for R1 and for R2. It’s the same on both.'),
        why: `${WHY[kind]} Compare the two outputs line by line, and only that value is wrong.`,
      };
    },
  },
  {
    id: 'af', topic: 4, subtopic: 'QoS', n: 8,
    make: (rng, i) => {
      const [c, d] = [[1, 1], [2, 1], [3, 1], [4, 1], [2, 2], [3, 2], [1, 3], [4, 3]][i];
      const v = 8 * c + 2 * d;
      return {
        question: `A packet is marked AF${c}${d}. What is that DSCP value as a decimal number?`,
        right: String(v),
        wrong: [c * 10 + d, 8 * d + 2 * c === v ? v + 4 : 8 * d + 2 * c, 8 * c + d].map(String).filter((x) => x !== String(v)).concat(String(v + 8)),
        not: (x) => (Number(x) === c * 10 + d ? 'This reads the two digits as one number.' : Number(x) === 8 * c + d ? 'The drop number has to be multiplied by 2 as well.' : 'Check the sum: the class times 8, plus the drop number times 2.'),
        why: `Multiply the class by 8 and the drop number by 2, then add them: ${c} x 8 + ${d} x 2 = ${v}.`,
      };
    },
  },
  {
    id: 'strat', topic: 4, subtopic: 'NTP', n: 8,
    make: (rng) => {
      const s = shuffle([1, 2, 3, 4, 5, 6], rng).slice(0, 4);
      const rows = s.map((x, k) => ({ ip: `10.${k + 1}.${randInt(1, 200, rng)}.1`, s: x, r: true }));
      const dead = randInt(0, 3, rng);
      rows[dead].r = false;
      const live = rows.filter((x) => x.r).sort((a, b) => a.s - b.s);
      return {
        question: 'R1 has these four NTP servers, and none is marked "prefer". All that answer are accurate. What will R1’s own stratum be?',
        exhibit: `Server          Stratum   Reach\n${rows.map((x) => `${pad(x.ip, 16)}${pad(x.s, 10)}${x.r ? '377' : '0'}`).join('\n')}`,
        right: String(live[0].s + 1),
        wrong: uniq([live[0].s, rows[dead].s + 1, live[1].s + 1, live[0].s + 2]).filter((x) => x !== live[0].s + 1).map(String),
        not: (x) => (Number(x) === live[0].s ? 'This is the best server’s own stratum. R1 is one step further away.' : Number(x) === rows[dead].s + 1 ? `This uses ${rows[dead].ip}, which never answered.` : Number(x) === live[1].s + 1 ? 'This uses a server that is further from the source than the best one.' : 'R1 adds one to the server’s stratum, not two.'),
        why: `A reach of 0 means the server never answered. The best one that does is ${live[0].ip} at stratum ${live[0].s}, and R1 is one step further from the source, so it is stratum ${live[0].s + 1}.`,
      };
    },
  },
  {
    id: 'psec', topic: 5, subtopic: 'Layer 2 security', n: 12,
    make: (rng, i) => {
      const mode = ['Shutdown', 'Restrict', 'Protect'][i % 3];
      const max = randInt(1, 4, rng);
      const full = i % 4 !== 3;
      const now = full ? max : max - 1;
      const ANS = {
        Shutdown: 'The port goes into err-disabled',
        Restrict: 'The new device is blocked, and the violation is counted',
        Protect: 'The new device is blocked, and nothing is recorded',
        ok: 'The new device can use the port',
      };
      const right = full ? ANS[mode as 'Shutdown'] : ANS.ok;
      return {
        question: 'One more device with a new MAC address is connected to this port. What happens?',
        exhibit: `Port Security              : Enabled\nPort Status                : Secure-up\nViolation Mode             : ${mode}\nMaximum MAC Addresses      : ${max}\nTotal MAC Addresses        : ${now}\nLast Source Address:Vlan   : ${mac(rng)}:${randInt(1, 9, rng) * 10}\nSecurity Violation Count   : 0`,
        right,
        wrong: Object.values(ANS).filter((x) => x !== right),
        not: (x) => { const m = (['Shutdown', 'Restrict', 'Protect'] as const).find((k) => ANS[k] === x); return !full ? `Nothing is blocked until the port goes over its limit of ${max}.` : m ? `That’s what ${m} mode does. This port uses ${mode}.` : `The port is full. It already has ${now} of ${max} addresses.`; },
        why: full ? `The port already has ${now} of ${max} allowed addresses, so one more is a violation. ${mode} mode ${mode === 'Shutdown' ? 'turns the port off' : mode === 'Restrict' ? 'drops the extra frames and raises the counter' : 'drops the extra frames silently'}.` : `The port allows ${max} address${max === 1 ? '' : 'es'} and has learned ${now || 'none'}, so there is room for one more.`,
        difficulty: 2,
      };
    },
  },
];

/** For each question, what's wrong with each wrong choice. */
export const CHOICE_NOTES: Record<string, Record<string, string>> = {};

function build(t: Template): Question[] {
  const out: Question[] = [];
  const seen = new Set<string>();
  for (let k = 0; k < t.n; k++) {
    for (let tryNo = 0; ; tryNo++) {
      if (tryNo > 200) throw new Error(`No valid question for ${t.id} ${k}`);
      let h = 7;
      for (const c of `${t.id}:${k}:${tryNo}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
      const m = t.make(seeded(h), k);
      if (!m) continue;
      const right = Array.isArray(m.right) ? m.right : [m.right];
      const wrong = uniq(m.wrong).filter((w) => !right.includes(w)).slice(0, right.length > 1 ? 2 : 3);
      const text = `${m.question}|${m.exhibit ?? ''}`;
      if (right.length + wrong.length < 4 || seen.has(text)) continue;
      seen.add(text);
      CHOICE_NOTES[`g-${t.id}-${k + 1}`] = Object.fromEntries(wrong.map((w) => [w, m.not(w, m.wrong.indexOf(w))]));
      out.push({
        id: `g-${t.id}-${k + 1}`,
        topic: t.topic,
        subtopic: t.subtopic,
        type: Array.isArray(m.right) ? 'multi' : 'single',
        difficulty: m.difficulty ?? 3,
        question: m.question,
        ...(m.exhibit ? { exhibit: m.exhibit } : {}),
        options: [...right, ...wrong],
        answer: Array.isArray(m.right) ? right.map((_, i) => i) : 0,
        explanation: m.why,
        source: 'original',
      });
      break;
    }
  }
  return out;
}

export const SCENARIOS: Question[] = TEMPLATES.flatMap(build);
