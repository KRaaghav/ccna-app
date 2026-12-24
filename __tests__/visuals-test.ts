import { LABS } from '../src/data/labs';
import { nodeFor, onlineLine } from '../src/lib/labView';
import { seeded } from '../src/lib/random';
import { generateSubnetProblem, ipToInt, subnetInfo } from '../src/lib/subnet';
import { bitRows, blockView } from '../src/lib/subnetView';

describe('subnet pictures', () => {
  it('splits an address into bits and marks the network part', () => {
    const rows = bitRows('192.168.10.77', 26);
    expect(rows.map((r) => r.octet)).toEqual([192, 168, 10, 77]);
    expect(rows[3].bits.map((b) => (b.on ? 1 : 0)).join('')).toBe('01001101');
    expect(rows.flatMap((r) => r.bits).filter((b) => b.network)).toHaveLength(26);
  });
  it('finds the block an address falls in', () => {
    expect(blockView('192.168.10.77', 26)).toEqual({ octet: 4, size: 64, value: 77, start: 64, end: 127, count: 4, index: 1 });
    expect(blockView('10.20.35.4', 20)).toMatchObject({ octet: 3, size: 16, start: 32, end: 47 });
    expect(blockView('10.20.35.4', 24)).toMatchObject({ octet: 3, size: 1, start: 35, end: 35 });
  });
  it('always agrees with the real subnet math', () => {
    const rng = seeded(4);
    for (let i = 0; i < 600; i++) {
      const p = generateSubnetProblem((['easy', 'medium', 'hard'] as const)[i % 3], rng);
      const v = blockView(p.ip, p.prefix);
      const info = subnetInfo(p.ip, p.prefix);
      const octet = (ip: string) => (ipToInt(ip) >>> (32 - v.octet * 8)) & 255;
      expect(v.start).toBe(octet(info.network));
      expect(v.end).toBe(octet(info.broadcast));
    }
  });
});

it('says which devices came online', () => {
  expect(onlineLine(['SW1'])).toBe('SW1 is online');
  expect(onlineLine(['R1', 'R2'])).toBe('R1 and R2 are online');
});

it('every lab device can be tapped on its diagram', () => {
  for (const lab of LABS) for (const d of lab.devices) expect(nodeFor(lab.topology, d.name)?.kind).toBe(d.kind);
});
