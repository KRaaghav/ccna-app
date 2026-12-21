import { binaryToIp, convertNumber, ipToBases, wildcardRange } from '../src/lib/convert';
import { seeded } from '../src/lib/random';
import {
  allocateVlsm,
  checkSubnetAnswer,
  compressIPv6,
  eui64Address,
  eui64InterfaceId,
  expandIPv6,
  generateSubnetProblem,
  generateV6Problem,
  generateVlsmProblem,
  intToIp,
  ipToInt,
  maskToPrefix,
  parseCidr,
  prefixForHosts,
  prefixToMask,
  subnetInfo,
  usableHosts,
  wildcardFromPrefix,
} from '../src/lib/subnet';

describe('IPv4 conversions', () => {
  it('round-trips addresses including high first octets', () => {
    for (const ip of ['0.0.0.0', '10.0.0.1', '192.168.1.255', '255.255.255.255', '223.1.2.3']) {
      expect(intToIp(ipToInt(ip))).toBe(ip);
    }
    expect(ipToInt('255.255.255.255')).toBe(4294967295);
  });

  it('rejects bad addresses', () => {
    expect(() => ipToInt('256.1.1.1')).toThrow();
    expect(() => ipToInt('1.2.3')).toThrow();
    expect(() => ipToInt('a.b.c.d')).toThrow();
  });

  it('converts prefixes and masks', () => {
    expect(prefixToMask(0)).toBe('0.0.0.0');
    expect(prefixToMask(8)).toBe('255.0.0.0');
    expect(prefixToMask(20)).toBe('255.255.240.0');
    expect(prefixToMask(27)).toBe('255.255.255.224');
    expect(prefixToMask(32)).toBe('255.255.255.255');
    expect(maskToPrefix('255.255.255.192')).toBe(26);
    expect(maskToPrefix('0.0.0.0')).toBe(0);
    expect(() => maskToPrefix('255.0.255.0')).toThrow();
  });

  it('computes wildcard masks', () => {
    expect(wildcardFromPrefix(24)).toBe('0.0.0.255');
    expect(wildcardFromPrefix(30)).toBe('0.0.0.3');
    expect(wildcardFromPrefix(19)).toBe('0.0.31.255');
  });
});

describe('subnetInfo', () => {
  it('handles a /27', () => {
    const s = subnetInfo('192.168.10.77', 27);
    expect(s).toMatchObject({
      network: '192.168.10.64',
      broadcast: '192.168.10.95',
      firstHost: '192.168.10.65',
      lastHost: '192.168.10.94',
      hosts: 30,
      mask: '255.255.255.224',
      wildcard: '0.0.0.31',
    });
  });

  it('handles prefixes that cross octets', () => {
    const s = subnetInfo('172.16.45.130', 19);
    expect(s.network).toBe('172.16.32.0');
    expect(s.broadcast).toBe('172.16.63.255');
    expect(s.hosts).toBe(8190);
    const t = subnetInfo('10.200.3.4', 11);
    expect(t.network).toBe('10.192.0.0');
    expect(t.broadcast).toBe('10.223.255.255');
  });

  it('handles /30, /31, /32', () => {
    expect(subnetInfo('10.0.0.6', 30)).toMatchObject({ network: '10.0.0.4', firstHost: '10.0.0.5', lastHost: '10.0.0.6', hosts: 2 });
    expect(subnetInfo('10.0.0.7', 31)).toMatchObject({ network: '10.0.0.6', firstHost: '10.0.0.6', lastHost: '10.0.0.7', hosts: 2 });
    expect(subnetInfo('10.0.0.7', 32)).toMatchObject({ network: '10.0.0.7', broadcast: '10.0.0.7', hosts: 1 });
  });

  it('handles addresses with the top bit set', () => {
    expect(subnetInfo('200.1.1.200', 25).network).toBe('200.1.1.128');
  });

  it('matches a brute-force reference for random inputs', () => {
    const rng = seeded(42);
    for (let i = 0; i < 500; i++) {
      const ipInt = Math.floor(rng() * 2 ** 32);
      const prefix = Math.floor(rng() * 31);
      const size = 2 ** (32 - prefix);
      const net = Math.floor(ipInt / size) * size;
      const s = subnetInfo(intToIp(ipInt), prefix);
      expect(s.network).toBe(intToIp(net));
      expect(s.broadcast).toBe(intToIp(net + size - 1));
    }
  });
});

describe('helpers', () => {
  it('counts usable hosts', () => {
    expect(usableHosts(24)).toBe(254);
    expect(usableHosts(26)).toBe(62);
    expect(usableHosts(16)).toBe(65534);
  });

  it('finds the smallest prefix for a host count', () => {
    expect(prefixForHosts(2)).toBe(30);
    expect(prefixForHosts(30)).toBe(27);
    expect(prefixForHosts(31)).toBe(26);
    expect(prefixForHosts(254)).toBe(24);
    expect(prefixForHosts(255)).toBe(23);
  });

  it('parses CIDR and dotted masks', () => {
    expect(parseCidr('10.1.1.1/8')).toEqual({ ip: '10.1.1.1', prefix: 8 });
    expect(parseCidr(' 10.1.1.1 / 26 ')).toEqual({ ip: '10.1.1.1', prefix: 26 });
    expect(parseCidr('10.1.1.1 255.255.255.0')).toEqual({ ip: '10.1.1.1', prefix: 24 });
    expect(() => parseCidr('hello')).toThrow();
  });

  it('checks answers leniently', () => {
    expect(checkSubnetAnswer({ answer: '8190' }, '8,190')).toBe(true);
    expect(checkSubnetAnswer({ answer: '10.0.0.0' }, ' 10.0.0.0 ')).toBe(true);
    expect(checkSubnetAnswer({ answer: '10.0.0.0' }, '10.0.0.1')).toBe(false);
  });
});

describe('problem generator', () => {
  it('generates self-consistent problems at every difficulty', () => {
    const rng = seeded(7);
    for (const d of ['easy', 'medium', 'hard'] as const) {
      for (let i = 0; i < 200; i++) {
        const p = generateSubnetProblem(d, rng);
        expect(p.prefix).toBeGreaterThanOrEqual(d === 'easy' ? 24 : d === 'medium' ? 16 : 8);
        expect(p.prefix).toBeLessThanOrEqual(30);
        const info = subnetInfo(p.ip, p.prefix);
        expect(p.answer).toBe(p.ask === 'hosts' ? String(info.hosts) : info[p.ask]);
        expect(p.steps.length).toBeGreaterThan(2);
      }
    }
  });

  it('is repeatable with the same seed', () => {
    expect(generateSubnetProblem('hard', seeded(1))).toEqual(generateSubnetProblem('hard', seeded(1)));
  });
});

describe('VLSM', () => {
  it('allocates largest first, back-to-back', () => {
    const out = allocateVlsm('192.168.1.0', 24, [
      { name: 'B', hosts: 25 },
      { name: 'A', hosts: 100 },
      { name: 'WAN', hosts: 2 },
      { name: 'C', hosts: 10 },
    ]);
    expect(out.map((o) => `${o.name} ${o.network}/${o.prefix}`)).toEqual([
      'A 192.168.1.0/25',
      'B 192.168.1.128/27',
      'C 192.168.1.160/28',
      'WAN 192.168.1.176/30',
    ]);
  });

  it('throws when it does not fit', () => {
    expect(() => allocateVlsm('192.168.1.0', 24, [{ name: 'A', hosts: 200 }, { name: 'B', hosts: 100 }])).toThrow();
  });

  it('generates problems that never overlap', () => {
    const rng = seeded(3);
    for (let i = 0; i < 50; i++) {
      const p = generateVlsmProblem('hard', rng);
      let prevEnd = -1;
      for (const s of p.solution) {
        const start = ipToInt(s.network);
        expect(start).toBeGreaterThan(prevEnd);
        expect(usableHosts(s.prefix)).toBeGreaterThanOrEqual(s.hosts);
        prevEnd = ipToInt(s.broadcast);
      }
    }
  });
});

describe('IPv6', () => {
  it('expands addresses', () => {
    expect(expandIPv6('2001:db8::1')).toBe('2001:0db8:0000:0000:0000:0000:0000:0001');
    expect(expandIPv6('::')).toBe('0000:0000:0000:0000:0000:0000:0000:0000');
    expect(expandIPv6('fe80::')).toBe('fe80:0000:0000:0000:0000:0000:0000:0000');
    expect(() => expandIPv6('1::2::3')).toThrow();
    expect(() => expandIPv6('12345::')).toThrow();
    expect(() => expandIPv6('1:2:3:4:5:6:7')).toThrow();
  });

  it('compresses to the RFC 5952 shortest form', () => {
    expect(compressIPv6('2001:0db8:0000:0000:0000:ff00:0042:8329')).toBe('2001:db8::ff00:42:8329');
    expect(compressIPv6('2001:0db8:0000:0001:0000:0000:0000:0001')).toBe('2001:db8:0:1::1');
    // a single zero group is NOT replaced by ::
    expect(compressIPv6('2001:0db8:0000:0001:0001:0001:0001:0001')).toBe('2001:db8:0:1:1:1:1:1');
    // tie → leftmost run wins
    expect(compressIPv6('2001:0:0:1:0:0:1:1')).toBe('2001::1:0:0:1:1');
    expect(compressIPv6('0:0:0:0:0:0:0:1')).toBe('::1');
    expect(compressIPv6('FE80:0:0:0:0:0:0:0')).toBe('fe80::');
  });

  it('builds EUI-64 interface IDs', () => {
    expect(eui64InterfaceId('00:1A:2B:3C:4D:5E')).toBe('021a:2bff:fe3c:4d5e');
    expect(eui64InterfaceId('0200.0000.0001')).toBe('0000:00ff:fe00:0001');
    expect(eui64Address('2001:db8:1:1::', '001a.2b3c.4d5e')).toBe('2001:db8:1:1:21a:2bff:fe3c:4d5e');
  });

  it('generates consistent v6 problems', () => {
    const rng = seeded(11);
    for (let i = 0; i < 200; i++) {
      const p = generateV6Problem('medium', rng);
      if (p.kind === 'compress') expect(compressIPv6(p.given)).toBe(p.answer);
      if (p.kind === 'expand') expect(expandIPv6(p.given)).toBe(p.answer);
      if (p.kind === 'eui64') expect(p.answer).toMatch(/fffe|ff:fe/);
    }
  });
});


describe('toolbox conversions', () => {
  it('converts between bases', () => {
    expect(convertNumber('192', 'dec')).toEqual({ dec: '192', bin: '11000000', hex: '0xC0' });
    expect(convertNumber('1010', 'bin')?.dec).toBe('10');
    expect(convertNumber('ff', 'hex')?.dec).toBe('255');
    expect(convertNumber('256', 'dec')?.bin).toBe('00000001 00000000');
    expect(convertNumber('12a', 'dec')).toBeNull();
    expect(convertNumber('2', 'bin')).toBeNull();
  });
  it('converts IP addresses', () => {
    expect(ipToBases('192.168.1.10')?.bin).toBe('11000000.10101000.00000001.00001010');
    expect(ipToBases('10.0.0.255')?.hex).toBe('0A.00.00.FF');
    expect(binaryToIp('11000000.10101000.00000001.00001010')).toBe('192.168.1.10');
  });
  it('finds wildcard ranges', () => {
    expect(wildcardRange('10.1.4.0', '0.0.3.255')).toEqual({ first: '10.1.4.0', last: '10.1.7.255', count: 1024 });
    expect(wildcardRange('10.1.4.9', '0.0.0.0')).toEqual({ first: '10.1.4.9', last: '10.1.4.9', count: 1 });
    expect(wildcardRange('10.1.4.0', '0.0.255.0')).toBeNull();
  });
});
