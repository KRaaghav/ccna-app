// IPv4 / IPv6 subnet math plus the random problem generators for the trainer.
// IPv4 addresses are handled as unsigned 32-bit integers. JavaScript bit
// operators work on *signed* 32-bit ints, so every result goes through `>>> 0`
// to turn it back into an unsigned number.

import { pick, randInt, Rng, shuffle } from './random';

// ---------- IPv4 basics ----------

export function ipToInt(ip: string): number {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) throw new Error(`Invalid IPv4 address: ${ip}`);
  return (
    parts.reduce((acc, p) => {
      if (!/^\d{1,3}$/.test(p)) throw new Error(`Invalid IPv4 address: ${ip}`);
      const n = Number(p);
      if (n > 255) throw new Error(`Invalid IPv4 address: ${ip}`);
      return acc * 256 + n;
    }, 0) >>> 0
  );
}

export function intToIp(n: number): string {
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export function isValidIPv4(ip: string): boolean {
  try {
    ipToInt(ip);
    return true;
  } catch {
    return false;
  }
}

export function prefixToMaskInt(prefix: number): number {
  if (prefix < 0 || prefix > 32) throw new Error(`Invalid prefix: ${prefix}`);
  // Shifting by 32 is a no-op in JS, so /0 needs a special case.
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

export function prefixToMask(prefix: number): string {
  return intToIp(prefixToMaskInt(prefix));
}

/** Returns the prefix length, or throws if the mask has non-contiguous 1s (e.g. 255.0.255.0). */
export function maskToPrefix(mask: string): number {
  const m = ipToInt(mask);
  const inverted = ~m >>> 0;
  // A valid mask inverted is 2^k - 1, so (inverted + 1) must be a power of two.
  if ((inverted & (inverted + 1)) !== 0) throw new Error(`Invalid subnet mask: ${mask}`);
  let prefix = 0;
  for (let i = 31; i >= 0; i--) if ((m >>> i) & 1) prefix++;
  return prefix;
}

export function wildcardFromPrefix(prefix: number): string {
  return intToIp(~prefixToMaskInt(prefix) >>> 0);
}

/** Usable host count. /31 = 2 (point-to-point, RFC 3021) and /32 = 1 (single host route). */
export function usableHosts(prefix: number): number {
  if (prefix === 32) return 1;
  if (prefix === 31) return 2;
  return 2 ** (32 - prefix) - 2;
}

export interface SubnetInfo {
  ip: string;
  prefix: number;
  mask: string;
  wildcard: string;
  network: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  hosts: number;
  blockSize: number;
}

export function subnetInfo(ip: string, prefix: number): SubnetInfo {
  const ipInt = ipToInt(ip);
  const mask = prefixToMaskInt(prefix);
  const network = (ipInt & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const small = prefix >= 31;
  return {
    ip,
    prefix,
    mask: intToIp(mask),
    wildcard: wildcardFromPrefix(prefix),
    network: intToIp(network),
    broadcast: intToIp(broadcast),
    firstHost: intToIp(small ? network : network + 1),
    lastHost: intToIp(small ? broadcast : broadcast - 1),
    hosts: usableHosts(prefix),
    blockSize: 2 ** (32 - prefix),
  };
}

/** Parses "10.1.2.3/24" or "10.1.2.3 255.255.255.0". */
export function parseCidr(input: string): { ip: string; prefix: number } {
  const s = input.trim();
  const slash = s.match(/^(\S+)\s*\/\s*(\d{1,2})$/);
  if (slash) {
    const prefix = Number(slash[2]);
    if (!isValidIPv4(slash[1]) || prefix > 32) throw new Error('Invalid CIDR');
    return { ip: slash[1], prefix };
  }
  const spaced = s.split(/\s+/);
  if (spaced.length === 2 && isValidIPv4(spaced[0])) {
    return { ip: spaced[0], prefix: maskToPrefix(spaced[1]) };
  }
  throw new Error('Enter an address like 192.168.1.10/26');
}

/** Smallest prefix whose subnet still fits `hosts` usable addresses (stays at /30 or bigger). */
export function prefixForHosts(hosts: number): number {
  for (let p = 30; p >= 0; p--) if (usableHosts(p) >= hosts) return p;
  throw new Error('Too many hosts');
}

// ---------- Worked solutions ----------

/** Plain-language steps a student would follow on paper. */
export function workedSteps(ip: string, prefix: number): string[] {
  const info = subnetInfo(ip, prefix);
  const octetIndex = Math.min(3, Math.floor(prefix / 8)); // the "interesting" octet
  const ipOctets = ip.split('.').map(Number);
  const maskOctets = info.mask.split('.').map(Number);
  const steps: string[] = [];
  steps.push(`/${prefix} means the mask is ${info.mask}.`);
  if (prefix % 8 === 0) {
    steps.push(
      `The prefix lands exactly on an octet boundary, so the network keeps the first ${prefix / 8} octet(s) and zeroes the rest.`,
    );
  } else {
    const block = 256 - maskOctets[octetIndex];
    const value = ipOctets[octetIndex];
    const start = Math.floor(value / block) * block;
    steps.push(
      `The interesting octet is octet ${octetIndex + 1} (mask value ${maskOctets[octetIndex]}). Block size = 256 − ${maskOctets[octetIndex]} = ${block}.`,
    );
    steps.push(
      `Count in blocks of ${block}: the address has ${value} in that octet, which falls in the block starting at ${start} (next block starts at ${start + block}).`,
    );
  }
  steps.push(`Network address = ${info.network} (all host bits 0).`);
  steps.push(`Broadcast address = ${info.broadcast} (all host bits 1, one less than the next network).`);
  if (prefix <= 30) {
    steps.push(`First host = network + 1 = ${info.firstHost}. Last host = broadcast − 1 = ${info.lastHost}.`);
    steps.push(`Host bits = 32 − ${prefix} = ${32 - prefix}, so usable hosts = 2^${32 - prefix} − 2 = ${info.hosts}.`);
  }
  steps.push(`Wildcard mask = 255.255.255.255 − mask = ${info.wildcard}.`);
  return steps;
}

// ---------- IPv4 problem generator ----------

export type Difficulty = 'easy' | 'medium' | 'hard';
export type SubnetAsk = 'network' | 'broadcast' | 'firstHost' | 'lastHost' | 'hosts' | 'mask' | 'wildcard';

export const ASK_LABELS: Record<SubnetAsk, string> = {
  network: 'network address',
  broadcast: 'broadcast address',
  firstHost: 'first usable host',
  lastHost: 'last usable host',
  hosts: 'number of usable hosts',
  mask: 'subnet mask (dotted decimal)',
  wildcard: 'wildcard mask',
};

export interface SubnetProblem {
  ip: string;
  prefix: number;
  ask: SubnetAsk;
  prompt: string;
  answer: string;
  steps: string[];
}

function randomHostIp(difficulty: Difficulty, rng: Rng): string {
  const first =
    difficulty === 'easy' ? 192 : pick([10, 172, 192, randInt(1, 223, rng)], rng);
  const second = first === 192 ? 168 : first === 172 ? randInt(16, 31, rng) : randInt(0, 255, rng);
  return [first, second, randInt(0, 255, rng), randInt(1, 254, rng)].join('.');
}

const PREFIX_RANGES: Record<Difficulty, [number, number]> = {
  easy: [24, 30], // only the last octet changes
  medium: [16, 30],
  hard: [8, 30],
};

export function generateSubnetProblem(difficulty: Difficulty, rng: Rng = Math.random): SubnetProblem {
  const [lo, hi] = PREFIX_RANGES[difficulty];
  let prefix = randInt(lo, hi, rng);
  // Hard mode avoids "easy" octet-aligned prefixes most of the time.
  if (difficulty === 'hard' && prefix % 8 === 0) prefix += randInt(1, 6, rng);
  const ip = randomHostIp(difficulty, rng);
  const asks: SubnetAsk[] = ['network', 'broadcast', 'firstHost', 'lastHost', 'hosts', 'mask', 'wildcard'];
  const ask = pick(asks, rng);
  const info = subnetInfo(ip, prefix);
  const answer = ask === 'hosts' ? String(info.hosts) : info[ask];
  return {
    ip,
    prefix,
    ask,
    prompt: `What is the ${ASK_LABELS[ask]} for ${ip}/${prefix}?`,
    answer,
    steps: workedSteps(ip, prefix),
  };
}

/** Lenient comparison: ignores spaces and accepts "1,022" for numbers. */
export function checkSubnetAnswer(problem: { answer: string }, input: string): boolean {
  const clean = input.replace(/[\s,]/g, '');
  return clean === problem.answer;
}

// ---------- VLSM ----------

export interface VlsmRequirement {
  name: string;
  hosts: number;
}

export interface VlsmAllocation extends VlsmRequirement {
  network: string;
  prefix: number;
  mask: string;
  firstHost: string;
  lastHost: string;
  broadcast: string;
}

/**
 * Classic VLSM: sort by size (largest first) and hand out subnets back-to-back.
 * Largest-first guarantees each subnet starts on a valid boundary for its size.
 */
export function allocateVlsm(base: string, basePrefix: number, reqs: VlsmRequirement[]): VlsmAllocation[] {
  const baseInfo = subnetInfo(base, basePrefix);
  let cursor = ipToInt(baseInfo.network);
  const end = ipToInt(baseInfo.broadcast);
  const sorted = reqs.slice().sort((a, b) => b.hosts - a.hosts);
  return sorted.map((r) => {
    const prefix = prefixForHosts(r.hosts);
    if (prefix < basePrefix) throw new Error(`${r.name} does not fit in /${basePrefix}`);
    const info = subnetInfo(intToIp(cursor), prefix);
    if (ipToInt(info.broadcast) > end) throw new Error('Not enough address space');
    cursor = ipToInt(info.broadcast) + 1;
    return {
      ...r,
      network: info.network,
      prefix,
      mask: info.mask,
      firstHost: info.firstHost,
      lastHost: info.lastHost,
      broadcast: info.broadcast,
    };
  });
}

export interface VlsmProblem {
  base: string;
  basePrefix: number;
  reqs: VlsmRequirement[];
  solution: VlsmAllocation[];
  steps: string[];
}

const LAN_NAMES = ['Sales', 'Engineering', 'HR', 'Guest Wi-Fi', 'Servers', 'Voice', 'Lab', 'Admin'];

export function generateVlsmProblem(difficulty: Difficulty, rng: Rng = Math.random): VlsmProblem {
  const count = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 4 : 5;
  const base = `192.168.${randInt(0, 254, rng)}.0`;
  const basePrefix = 24;
  // Retry until the random sizes fit in a /24 (they usually do on the first try).
  for (;;) {
    const names = shuffle(LAN_NAMES, rng).slice(0, count - 1);
    const maxHosts = difficulty === 'easy' ? 60 : 100;
    const reqs: VlsmRequirement[] = names.map((name) => ({ name, hosts: randInt(3, maxHosts, rng) }));
    reqs.push({ name: 'WAN link', hosts: 2 });
    try {
      const solution = allocateVlsm(base, basePrefix, reqs);
      const steps = [
        'Sort the subnets from largest to smallest so every subnet starts on a valid boundary.',
        ...solution.map(
          (s) =>
            `${s.name} needs ${s.hosts} hosts → smallest fit is /${s.prefix} (${usableHosts(s.prefix)} usable). Assign ${s.network}/${s.prefix}; the next subnet starts after ${s.broadcast}.`,
        ),
      ];
      return { base, basePrefix, reqs, solution, steps };
    } catch {
      // didn't fit; try new sizes
    }
  }
}

// ---------- IPv6 ----------

/** Expands any valid IPv6 address to 8 groups of 4 hex digits. */
export function expandIPv6(addr: string): string {
  const a = addr.trim().toLowerCase();
  if (!/^[0-9a-f:]+$/.test(a) || (a.match(/::/g) || []).length > 1) throw new Error('Invalid IPv6 address');
  let groups: string[];
  if (a.includes('::')) {
    const [left, right] = a.split('::');
    const l = left ? left.split(':') : [];
    const r = right ? right.split(':') : [];
    const missing = 8 - l.length - r.length;
    if (missing < 1) throw new Error('Invalid IPv6 address');
    groups = [...l, ...Array(missing).fill('0'), ...r];
  } else {
    groups = a.split(':');
  }
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) {
    throw new Error('Invalid IPv6 address');
  }
  return groups.map((g) => g.padStart(4, '0')).join(':');
}

/**
 * Shortest form (RFC 5952): drop leading zeros in each group, replace the
 * longest run of 2+ all-zero groups with "::" (leftmost run wins a tie).
 */
export function compressIPv6(addr: string): string {
  const groups = expandIPv6(addr)
    .split(':')
    .map((g) => g.replace(/^0+(?=.)/, ''));
  let bestStart = -1;
  let bestLen = 0;
  for (let i = 0; i < 8; ) {
    if (groups[i] !== '0') {
      i++;
      continue;
    }
    let j = i;
    while (j < 8 && groups[j] === '0') j++;
    if (j - i > bestLen) {
      bestStart = i;
      bestLen = j - i;
    }
    i = j;
  }
  if (bestLen < 2) return groups.join(':');
  const left = groups.slice(0, bestStart).join(':');
  const right = groups.slice(bestStart + bestLen).join(':');
  return `${left}::${right}`;
}

/** Interface ID from a MAC with EUI-64: split, insert FFFE, flip the 7th bit (U/L bit). */
export function eui64InterfaceId(mac: string): string {
  const hex = mac.toLowerCase().replace(/[^0-9a-f]/g, '');
  if (hex.length !== 12) throw new Error('MAC must have 12 hex digits');
  const firstByte = parseInt(hex.slice(0, 2), 16) ^ 0x02;
  const full = firstByte.toString(16).padStart(2, '0') + hex.slice(2, 6) + 'fffe' + hex.slice(6);
  return full.match(/.{4}/g)!.join(':');
}

/** Full EUI-64 address in shortest form. `prefix` is a /64 such as "2001:db8:1:1::". */
export function eui64Address(prefix64: string, mac: string): string {
  const pre = expandIPv6(prefix64).split(':').slice(0, 4).join(':');
  return compressIPv6(`${pre}:${eui64InterfaceId(mac)}`);
}

export type V6Kind = 'compress' | 'expand' | 'eui64';

export interface V6Problem {
  kind: V6Kind;
  prompt: string;
  given: string;
  answer: string;
  steps: string[];
}

function randomGroup(rng: Rng, zeroChance: number): string {
  if (rng() < zeroChance) return '0000';
  // Leading zeros are common in exam questions, so build groups like 00a1 or 0db8.
  const len = randInt(1, 4, rng);
  let g = '';
  for (let i = 0; i < len; i++) g += randInt(0, 15, rng).toString(16);
  return g.padStart(4, '0');
}

function randomFullV6(difficulty: Difficulty, rng: Rng): string {
  const groups = ['2001', '0db8'];
  for (let i = 2; i < 8; i++) groups.push(randomGroup(rng, difficulty === 'easy' ? 0.3 : 0.4));
  // Make sure there's a zero run worth compressing.
  const runStart = randInt(2, 5, rng);
  const runLen = difficulty === 'hard' ? randInt(2, 3, rng) : randInt(2, 4, rng);
  for (let i = runStart; i < Math.min(8, runStart + runLen); i++) groups[i] = '0000';
  return groups.join(':');
}

function randomMac(rng: Rng): string {
  const bytes = Array.from({ length: 6 }, () => randInt(0, 255, rng).toString(16).padStart(2, '0'));
  return `${bytes[0]}${bytes[1]}.${bytes[2]}${bytes[3]}.${bytes[4]}${bytes[5]}`; // Cisco dotted style
}

export function generateV6Problem(difficulty: Difficulty, rng: Rng = Math.random): V6Problem {
  const kind: V6Kind = pick(['compress', 'compress', 'expand', 'eui64'] as V6Kind[], rng);
  if (kind === 'eui64') {
    const prefix = compressIPv6(`2001:0db8:${randomGroup(rng, 0.3)}:${randomGroup(rng, 0.3)}::`);
    const mac = randomMac(rng);
    const hex = mac.replace(/\./g, '');
    const flipped = (parseInt(hex.slice(0, 2), 16) ^ 2).toString(16).padStart(2, '0');
    return {
      kind,
      given: `${prefix}/64, MAC ${mac}`,
      prompt: `Using EUI-64, what IPv6 address does the interface get? Prefix ${prefix}/64, MAC ${mac}. Give the shortest form.`,
      answer: eui64Address(prefix, mac),
      steps: [
        `Split the MAC in half: ${hex.slice(0, 6)} | ${hex.slice(6)}.`,
        `Insert FFFE in the middle: ${hex.slice(0, 6)}fffe${hex.slice(6)}.`,
        `Flip the 7th bit of the first byte: ${hex.slice(0, 2)} → ${flipped}.`,
        `Interface ID = ${eui64InterfaceId(mac)}.`,
        `Add it to the /64 prefix and shorten: ${eui64Address(prefix, mac)}.`,
      ],
    };
  }
  const full = randomFullV6(difficulty, rng);
  const short = compressIPv6(full);
  if (kind === 'expand') {
    return {
      kind,
      given: short,
      prompt: `Write ${short} in full (8 groups of 4 hex digits).`,
      answer: full,
      steps: [
        'Count the groups that are shown, then "::" stands for however many all-zero groups are missing to reach 8.',
        'Pad every group with leading zeros to 4 digits.',
        `Result: ${full}.`,
      ],
    };
  }
  return {
    kind,
    given: full,
    prompt: `Write ${full} in its shortest form.`,
    answer: short,
    steps: [
      'Remove leading zeros from every group (0db8 → db8, 0000 → 0).',
      'Replace the longest run of consecutive all-zero groups with "::" (only once; if two runs tie, use the first).',
      `Result: ${short}.`,
    ],
  };
}

export function checkV6Answer(problem: V6Problem, input: string): boolean {
  // Exact match: for "compress"/"eui64" the shortest form is the only right answer.
  return input.trim().toLowerCase().replace(/\s/g, '') === problem.answer;
}
