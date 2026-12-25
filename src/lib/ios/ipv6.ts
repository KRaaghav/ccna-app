// IPv6 addresses and prefixes as the simulated devices use them.

import { compressIPv6, expandIPv6 } from '../subnet';

const bits = (ip: string) =>
  expandIPv6(ip)
    .split(':')
    .map((g) => parseInt(g, 16).toString(2).padStart(16, '0'))
    .join('');

const tidy = (ip: string) => compressIPv6(ip).toUpperCase();

/** "2001:db8::1" in its shortest form, or null if it isn't an address. */
export function parseV6(ip: string): string | null {
  try {
    return tidy(ip);
  } catch {
    return null;
  }
}

/** "2001:db8:0:1::1/64" tidied up, or null if it isn't valid. */
export function parseV6Prefix(text: string): string | null {
  const m = /^([^/\s]+)\/(\d{1,3})$/.exec(text.trim());
  const ip = m && parseV6(m[1]);
  return ip && Number(m[2]) <= 128 ? `${ip}/${Number(m[2])}` : null;
}

/** The network an address with a prefix length belongs to. */
export function v6Net(prefix: string): string {
  const [ip, len] = prefix.split('/');
  const b = bits(ip).slice(0, Number(len)).padEnd(128, '0');
  return `${tidy(b.match(/.{16}/g)!.map((g) => parseInt(g, 2).toString(16)).join(':'))}/${len}`;
}

export function inV6Net(ip: string, net: string): boolean {
  const [base, len] = net.split('/');
  return bits(ip).slice(0, Number(len)) === bits(base).slice(0, Number(len));
}
