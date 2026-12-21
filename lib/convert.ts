// Number base conversions for the toolbox.

import { intToIp, ipToInt, isValidIPv4 } from './subnet';

export type Base = 'dec' | 'bin' | 'hex';

const PATTERN: Record<Base, RegExp> = { dec: /^\d+$/, bin: /^[01]+$/, hex: /^[0-9a-f]+$/i };
const RADIX: Record<Base, number> = { dec: 10, bin: 2, hex: 16 };

/** Converts a non-negative integer string between bases. Returns null if invalid or > 32 bits. */
export function convertNumber(input: string, from: Base): { dec: string; bin: string; hex: string } | null {
  const clean = input.trim().replace(/^0[bx]/i, '').replace(/[\s_]/g, '');
  if (!clean || !PATTERN[from].test(clean)) return null;
  const n = parseInt(clean, RADIX[from]);
  if (!Number.isFinite(n) || n > 0xffffffff) return null;
  const bits = Math.max(8, Math.ceil(n.toString(2).length / 8) * 8);
  const bin = n.toString(2).padStart(bits, '0').replace(/(.{8})(?=.)/g, '$1 ');
  return { dec: String(n), bin, hex: '0x' + n.toString(16).toUpperCase() };
}

/** 192.168.1.10 → binary and hex, octet by octet. */
export function ipToBases(ip: string): { bin: string; hex: string; int: number } | null {
  if (!isValidIPv4(ip)) return null;
  const octets = ip.split('.').map(Number);
  return {
    bin: octets.map((o) => o.toString(2).padStart(8, '0')).join('.'),
    hex: octets.map((o) => o.toString(16).toUpperCase().padStart(2, '0')).join('.'),
    int: ipToInt(ip),
  };
}

/** 11000000.10101000.00000001.00001010 → 192.168.1.10 */
export function binaryToIp(bin: string): string | null {
  const parts = bin.trim().split(/[.\s]+/);
  if (parts.length !== 4 || parts.some((p) => !/^[01]{1,8}$/.test(p))) return null;
  return parts.map((p) => parseInt(p, 2)).join('.');
}

/** Range of addresses an ACL address/wildcard pair matches (for contiguous wildcards). */
export function wildcardRange(addr: string, wildcard: string): { first: string; last: string; count: number } | null {
  if (!isValidIPv4(addr) || !isValidIPv4(wildcard)) return null;
  const w = ipToInt(wildcard);
  // Contiguous wildcard = 2^k - 1. Non-contiguous ones are legal in ACLs but rare on the exam.
  if ((w & (w + 1)) !== 0) return null;
  const first = (ipToInt(addr) & ~w) >>> 0;
  return { first: intToIp(first), last: intToIp((first | w) >>> 0), count: w + 1 };
}
