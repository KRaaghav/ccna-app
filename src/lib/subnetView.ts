// Numbers behind the subnet trainer's pictures: which bits are network bits,
// and where an address sits among the blocks of its interesting octet.

import { ipToInt, prefixToMaskInt } from './subnet';

/** 32 bits of the address in four groups of eight; `network` marks bits the mask covers. */
export function bitRows(ip: string, prefix: number): { octet: number; bits: { on: boolean; network: boolean }[] }[] {
  const n = ipToInt(ip);
  return Array.from({ length: 4 }, (_, o) => ({
    octet: (n >>> (24 - o * 8)) & 255,
    bits: Array.from({ length: 8 }, (_, b) => {
      const i = o * 8 + b;
      return { on: ((n >>> (31 - i)) & 1) === 1, network: i < prefix };
    }),
  }));
}

export interface BlockView {
  /** 1-4: the octet where the subnet boundary falls. */
  octet: number;
  /** Block size in that octet. */
  size: number;
  value: number;
  start: number;
  end: number;
  /** Total blocks in the octet and which one this address is in. */
  count: number;
  index: number;
}

export function blockView(ip: string, prefix: number): BlockView {
  const octet = Math.max(1, Math.min(4, Math.ceil(prefix / 8)));
  const shift = 32 - octet * 8;
  const mask = (prefixToMaskInt(prefix) >>> shift) & 255;
  const size = 256 - mask;
  const value = (ipToInt(ip) >>> shift) & 255;
  const index = Math.floor(value / size);
  return { octet, size, value, start: index * size, end: index * size + size - 1, count: 256 / size, index };
}
