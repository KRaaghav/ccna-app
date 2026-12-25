// Creating devices and reading derived facts (interface status, connected routes).

import { ipToInt, maskToPrefix, subnetInfo } from '../subnet';
import { inV6Net, v6Net } from './ipv6';
import { DeviceKind, DeviceState, IfaceState } from './types';

export function newIface(name: string, kind: DeviceKind): IfaceState {
  // Router ports ship shut down; switch ports ship enabled.
  const isRouterPort = kind === 'router' && !name.startsWith('Loopback');
  return {
    name,
    shutdown: isRouterPort,
    accessVlan: 1,
    nativeVlan: 1,
    accessGroup: {},
    helper: [],
  };
}

export interface DeviceOptions {
  kind: DeviceKind;
  hostname?: string;
  /** Interfaces that have a cable plugged in. Defaults to the first few ports. */
  connected?: string[];
}

export function createDevice(opts: DeviceOptions): DeviceState {
  const kind = opts.kind;
  const names =
    kind === 'router'
      ? ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2', 'Serial0/1/0', 'Serial0/1/1']
      : [...Array.from({ length: 24 }, (_, i) => `FastEthernet0/${i + 1}`), 'GigabitEthernet0/1', 'GigabitEthernet0/2', 'Vlan1'];
  const interfaces: Record<string, IfaceState> = {};
  for (const n of names) interfaces[n] = newIface(n, kind);
  if (kind === 'switch') interfaces.Vlan1.shutdown = true; // the default SVI is shut
  const defaultConnected =
    kind === 'router'
      ? ['GigabitEthernet0/0', 'GigabitEthernet0/1']
      : ['FastEthernet0/1', 'FastEthernet0/2', 'FastEthernet0/3', 'FastEthernet0/4', 'GigabitEthernet0/1', 'GigabitEthernet0/2'];
  return {
    kind,
    hostname: opts.hostname ?? (kind === 'router' ? 'Router' : 'Switch'),
    model: kind === 'router' ? 'ISR4321' : 'WS-C2960-24TT-L',
    interfaces,
    connected: opts.connected ?? defaultConnected,
    vlans: kind === 'switch' ? { 1: { name: 'default' } } : {},
    routes: [],
    ospf: [],
    acls: {},
    nat: { rules: [], pools: {} },
    dhcp: { excluded: [], pools: {} },
    users: {},
    lines: { con: {}, vty: {} },
    servicePasswordEncryption: false,
    stpMode: 'pvst',
    stpRootPrimary: [],
    stpPriority: {},
    dhcpSnooping: { enabled: false, vlans: '' },
    ntpServers: [],
    loggingHosts: [],
    ipv6Routing: false,
    ipv6Routes: [],
  };
}

/** Gets an interface, creating loopbacks/SVIs/subinterfaces/port-channels on first use. */
export function ensureIface(d: DeviceState, name: string): IfaceState | null {
  if (d.interfaces[name]) return d.interfaces[name];
  const sub = name.match(/^(.+)\.(\d+)$/);
  const creatable =
    name.startsWith('Loopback') ||
    (d.kind === 'switch' && (name.startsWith('Vlan') || name.startsWith('Port-channel'))) ||
    (d.kind === 'router' && sub && d.interfaces[sub[1]] && !sub[1].includes('.'));
  if (!creatable) return null;
  const iface = newIface(name, d.kind);
  if (sub || name.startsWith('Vlan')) iface.shutdown = false; // subinterfaces and new SVIs start enabled
  d.interfaces[name] = iface;
  return iface;
}

export type LinkStatus = 'up' | 'down' | 'administratively down';

/** Status/protocol columns for "show ip interface brief". */
export function ifaceStatus(d: DeviceState, i: IfaceState): { status: LinkStatus; protocol: 'up' | 'down' } {
  if (i.shutdown) return { status: 'administratively down', protocol: 'down' };
  const sub = i.name.match(/^(.+)\.\d+$/);
  if (sub) {
    const parent = d.interfaces[sub[1]];
    return parent ? ifaceStatus(d, parent) : { status: 'down', protocol: 'down' };
  }
  if (i.name.startsWith('Loopback')) return { status: 'up', protocol: 'up' };
  if (i.name.startsWith('Vlan')) {
    // An SVI is up when its VLAN exists and at least one port in it is up.
    const vlan = Number(i.name.slice(4));
    const anyUp = Object.values(d.interfaces).some(
      (p) => isPhysical(p) && !p.shutdown && d.connected.includes(p.name) && (p.mode === 'trunk' || p.accessVlan === vlan),
    );
    const up = !!d.vlans[vlan] && anyUp;
    return { status: up ? 'up' : 'down', protocol: up ? 'up' : 'down' };
  }
  if (i.name.startsWith('Port-channel')) {
    const id = Number(i.name.slice(12));
    const up = Object.values(d.interfaces).some((p) => p.channelGroup?.id === id && !p.shutdown && d.connected.includes(p.name));
    return { status: up ? 'up' : 'down', protocol: up ? 'up' : 'down' };
  }
  const up = d.connected.includes(i.name);
  return { status: up ? 'up' : 'down', protocol: up ? 'up' : 'down' };
}

export function isPhysical(i: IfaceState): boolean {
  return /^(FastEthernet|GigabitEthernet|Serial)\d+(\/\d+)+$/.test(i.name);
}

export function isUp(d: DeviceState, name: string): boolean {
  const i = d.interfaces[name];
  return !!i && ifaceStatus(d, i).protocol === 'up';
}

export interface ConnectedRoute {
  network: string;
  prefix: number;
  iface: string;
  addr: string;
}

/** Connected (C) routes: every up interface with an IP address. */
export function connectedRoutes(d: DeviceState): ConnectedRoute[] {
  return Object.values(d.interfaces)
    .filter((i) => i.ip && i.ip !== 'dhcp' && isUp(d, i.name))
    .map((i) => {
      const ip = i.ip as { addr: string; mask: string };
      const prefix = maskToPrefix(ip.mask);
      return { network: subnetInfo(ip.addr, prefix).network, prefix, iface: i.name, addr: ip.addr };
    });
}

/** Is `ip` reachable according to the routing table? (Used by ping.) */
export function routeLookup(d: DeviceState, ip: string): string | null {
  const target = ipToInt(ip);
  const candidates: { prefix: number; via: string }[] = [];
  for (const c of connectedRoutes(d)) {
    if (subnetInfo(ip, c.prefix).network === c.network) candidates.push({ prefix: c.prefix, via: c.iface });
  }
  for (const r of d.routes) {
    const p = maskToPrefix(r.mask);
    const mask = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
    if (((target & mask) >>> 0) === ipToInt(r.network)) candidates.push({ prefix: p, via: r.nextHop });
  }
  candidates.sort((a, b) => b.prefix - a.prefix); // longest prefix match
  return candidates[0]?.via ?? null;
}

/** The router ID OSPF would pick: manual, then highest loopback, then highest up interface. */
export function ospfRouterId(d: DeviceState, pid: number): string | null {
  const proc = d.ospf.find((p) => p.pid === pid);
  if (proc?.routerId) return proc.routerId;
  const withIp = Object.values(d.interfaces).filter((i) => i.ip && i.ip !== 'dhcp' && isUp(d, i.name));
  const pickHighest = (list: typeof withIp) =>
    list.map((i) => (i.ip as { addr: string }).addr).sort((a, b) => ipToInt(b) - ipToInt(a))[0] ?? null;
  return pickHighest(withIp.filter((i) => i.name.startsWith('Loopback'))) ?? pickHighest(withIp);
}

/** Which interfaces does an OSPF process run on (network statements + interface config)? */
export function ospfInterfaces(d: DeviceState, pid: number): { iface: string; area: number }[] {
  const proc = d.ospf.find((p) => p.pid === pid);
  if (!proc) return [];
  const out: { iface: string; area: number }[] = [];
  for (const i of Object.values(d.interfaces)) {
    if (i.ospf?.pid === pid) {
      out.push({ iface: i.name, area: i.ospf.area });
      continue;
    }
    if (!i.ip || i.ip === 'dhcp') continue;
    const addr = ipToInt(i.ip.addr);
    const hit = proc.networks.find((n) => {
      const w = ipToInt(n.wildcard);
      return ((addr & ~w) >>> 0) === ((ipToInt(n.network) & ~w) >>> 0);
    });
    if (hit) out.push({ iface: i.name, area: hit.area });
  }
  return out;
}

/** Connected IPv6 networks: every up interface with a global address. */
export function connectedV6(d: DeviceState): { net: string; addr: string; iface: string }[] {
  return Object.values(d.interfaces)
    .filter((i) => isUp(d, i.name))
    .flatMap((i) => (i.ipv6 ?? []).filter((a) => a.includes('/')).map((a) => ({ net: v6Net(a), addr: a.split('/')[0], iface: i.name })));
}

/** Can this IPv6 address be reached? Other networks need "ipv6 unicast-routing" and a route. */
export function reachesV6(d: DeviceState, ip: string): boolean {
  const near = connectedV6(d);
  if (near.some((c) => inV6Net(ip, c.net))) return true;
  return d.ipv6Routes.some((r) => inV6Net(ip, r.prefix) && near.some((c) => inV6Net(r.nextHop, c.net)));
}

/** The bridge priority a VLAN uses, before the VLAN number is added. */
export const bridgePriority = (d: DeviceState, vlan: number): number => d.stpPriority[vlan] ?? (d.stpRootPrimary.includes(vlan) ? 24576 : 32768);
