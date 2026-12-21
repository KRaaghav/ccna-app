// Parses and prints ACL entries like "permit tcp 10.0.0.0 0.0.0.255 host 1.2.3.4 eq 80".

import { intToIp, ipToInt, isValidIPv4 } from '../subnet';
import { Acl, AclEndpoint, AclEntry } from './types';

const PORT_NAMES: Record<string, number> = {
  ftp: 21,
  'ftp-data': 20,
  ssh: 22,
  telnet: 23,
  smtp: 25,
  domain: 53,
  tftp: 69,
  www: 80,
  http: 80,
  pop3: 110,
  ntp: 123,
  snmp: 161,
  https: 443,
  syslog: 514,
};

const PORT_DISPLAY: Record<number, string> = { 21: 'ftp', 22: '22', 23: 'telnet', 25: 'smtp', 53: 'domain', 69: 'tftp', 80: 'www', 110: 'pop3', 123: 'ntp', 161: 'snmp', 443: '443' };

export function isStandardNumber(n: number) {
  return (n >= 1 && n <= 99) || (n >= 1300 && n <= 1999);
}
export function isExtendedNumber(n: number) {
  return (n >= 100 && n <= 199) || (n >= 2000 && n <= 2699);
}

/** Reads one address spec starting at tokens[i]; returns it and the next index. */
function readEndpoint(tokens: string[], i: number, allowBareHost: boolean): { ep: AclEndpoint; next: number } | null {
  const t = tokens[i]?.toLowerCase();
  if (t === undefined) return null;
  if (t === 'any') return { ep: { any: true }, next: i + 1 };
  if (t === 'host') {
    if (!isValidIPv4(tokens[i + 1] ?? '')) return null;
    return { ep: { addr: tokens[i + 1], wildcard: '0.0.0.0' }, next: i + 2 };
  }
  if (!isValidIPv4(t)) return null;
  const w = tokens[i + 1];
  if (w && isValidIPv4(w)) {
    // IOS stores the address with wildcard bits already cleared.
    const addr = intToIp((ipToInt(t) & ~ipToInt(w)) >>> 0);
    return { ep: { addr, wildcard: w }, next: i + 2 };
  }
  // In a standard ACL, "permit 10.1.1.1" means host 10.1.1.1.
  return allowBareHost ? { ep: { addr: t, wildcard: '0.0.0.0' }, next: i + 1 } : null;
}

function readPort(tokens: string[], i: number): { port?: number; next: number } | null {
  if (tokens[i]?.toLowerCase() !== 'eq') return { next: i };
  const raw = tokens[i + 1]?.toLowerCase();
  if (!raw) return null;
  const port = /^\d+$/.test(raw) ? Number(raw) : PORT_NAMES[raw];
  if (port === undefined || port > 65535) return null;
  return { port, next: i + 2 };
}

/** tokens = everything after the ACL name, starting with permit/deny. Returns null if invalid. */
export function parseAclEntry(tokens: string[], type: 'standard' | 'extended', seq: number): AclEntry | null {
  const action = tokens[0]?.toLowerCase();
  if (action !== 'permit' && action !== 'deny') return null;
  if (type === 'standard') {
    const src = readEndpoint(tokens, 1, true);
    if (!src) return null;
    if (src.next < tokens.length && tokens[src.next].toLowerCase() !== 'log') return null;
    return { seq, action, src: src.ep };
  }
  const proto = tokens[1]?.toLowerCase();
  if (proto !== 'ip' && proto !== 'tcp' && proto !== 'udp' && proto !== 'icmp') return null;
  const src = readEndpoint(tokens, 2, false);
  if (!src) return null;
  const sp = proto === 'tcp' || proto === 'udp' ? readPort(tokens, src.next) : { next: src.next };
  if (!sp) return null;
  const dst = readEndpoint(tokens, sp.next, false);
  if (!dst) return null;
  const dp = proto === 'tcp' || proto === 'udp' ? readPort(tokens, dst.next) : { next: dst.next };
  if (!dp) return null;
  const rest = tokens.slice(dp.next).map((t) => t.toLowerCase());
  if (rest.some((t) => t !== 'log' && t !== 'established' && t !== 'echo' && t !== 'echo-reply')) return null;
  const srcEp = sp.port !== undefined ? { ...src.ep, port: sp.port } : src.ep;
  const dstEp = dp.port !== undefined ? { ...dst.ep, port: dp.port } : dst.ep;
  return { seq, action, protocol: proto, src: srcEp, dst: dstEp };
}

function epText(ep: AclEndpoint): string {
  let s = ep.any ? 'any' : ep.wildcard === '0.0.0.0' ? `host ${ep.addr}` : `${ep.addr} ${ep.wildcard}`;
  if (ep.port !== undefined) s += ` eq ${PORT_DISPLAY[ep.port] ?? ep.port}`;
  return s;
}

export function aclEntryText(e: AclEntry): string {
  if (e.remark !== undefined) return `remark ${e.remark}`;
  if (!e.protocol) return `${e.action} ${epText(e.src)}`;
  return `${e.action} ${e.protocol} ${epText(e.src)} ${epText(e.dst!)}`;
}

/** Does this endpoint match a specific address? Used by lab checks. */
export function endpointMatches(ep: AclEndpoint, ip: string): boolean {
  if (ep.any) return true;
  if (!ep.addr || !ep.wildcard) return false;
  const w = ipToInt(ep.wildcard);
  return ((ipToInt(ip) & ~w) >>> 0) === ((ipToInt(ep.addr) & ~w) >>> 0);
}

export interface TestPacket {
  protocol: 'tcp' | 'udp' | 'icmp';
  src: string;
  dst: string;
  port?: number;
}

/**
 * What an ACL does with a packet: the first matching line wins, and if nothing
 * matches the invisible "deny any" at the end drops it.
 */
export function evaluateAcl(acl: Acl, p: TestPacket): 'permit' | 'deny' {
  for (const e of acl.entries) {
    if (e.remark !== undefined) continue;
    if (!endpointMatches(e.src, p.src)) continue;
    if (acl.type === 'extended') {
      if (e.protocol !== 'ip' && e.protocol !== p.protocol) continue;
      if (!e.dst || !endpointMatches(e.dst, p.dst)) continue;
      if (e.dst.port !== undefined && e.dst.port !== p.port) continue;
    }
    return e.action;
  }
  return 'deny';
}
