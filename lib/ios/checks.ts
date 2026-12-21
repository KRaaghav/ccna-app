// Helpers that lab auto-checks use to inspect a device's config.
// They look at the resulting state, so any valid way of typing a command passes.

import { maskToPrefix } from '../subnet';
import { evaluateAcl, TestPacket } from './acl';
import { isUp, ospfInterfaces, ospfRouterId } from './device';
import { DeviceState, IfaceState } from './types';

export const iface = (d: DeviceState, name: string): IfaceState | undefined => d.interfaces[name];

export function hasIp(d: DeviceState, name: string, addr: string, prefix: number): boolean {
  const ip = d.interfaces[name]?.ip;
  return !!ip && ip !== 'dhcp' && ip.addr === addr && maskToPrefix(ip.mask) === prefix;
}

/** Has the IP and is up/up. */
export function ifaceReady(d: DeviceState, name: string, addr: string, prefix: number): boolean {
  return hasIp(d, name, addr, prefix) && isUp(d, name);
}

export function hasRoute(d: DeviceState, network: string, prefix: number, nextHop?: string, ad?: number): boolean {
  return d.routes.some(
    (r) => r.network === network && maskToPrefix(r.mask) === prefix && (!nextHop || r.nextHop === nextHop) && (ad === undefined || r.ad === ad),
  );
}

export function accessPort(d: DeviceState, name: string, vlan: number): boolean {
  const i = d.interfaces[name];
  return !!i && i.mode === 'access' && i.accessVlan === vlan;
}

export function trunkPort(d: DeviceState, name: string): boolean {
  return d.interfaces[name]?.mode === 'trunk';
}

export function vlanNamed(d: DeviceState, id: number, name: string): boolean {
  return d.vlans[id]?.name.toLowerCase() === name.toLowerCase();
}

/** Same VLAN set, however it was typed ("10,20" vs "10, 20" vs "10-11"). */
export function allowedVlansAre(d: DeviceState, name: string, expected: number[]): boolean {
  const spec = d.interfaces[name]?.allowedVlans;
  if (!spec) return false;
  const got = new Set<number>();
  for (const part of spec.split(',')) {
    const [a, b] = part.split('-').map(Number);
    for (let v = a; v <= (b || a); v++) got.add(v);
  }
  return got.size === expected.length && expected.every((v) => got.has(v));
}

export function ospfOn(d: DeviceState, ifName: string, area = 0): boolean {
  return d.ospf.some((p) => ospfInterfaces(d, p.pid).some((x) => x.iface === ifName && x.area === area));
}

export function ospfRid(d: DeviceState, rid: string): boolean {
  return d.ospf.some((p) => ospfRouterId(d, p.pid) === rid);
}

export function ospfPassive(d: DeviceState, ifName: string): boolean {
  return d.ospf.some((p) => p.passive.includes(ifName) || p.passiveDefault);
}

/** Result of the ACL applied to an interface/direction for a test packet; null if none applied. */
export function aclVerdict(d: DeviceState, ifName: string, dir: 'in' | 'out', p: TestPacket): 'permit' | 'deny' | null {
  const name = d.interfaces[ifName]?.accessGroup[dir];
  if (!name) return null;
  const acl = d.acls[name];
  if (!acl) return 'permit'; // IOS permits everything if the applied ACL doesn't exist
  return evaluateAcl(acl, p);
}

export function aclType(d: DeviceState, ifName: string, dir: 'in' | 'out'): 'standard' | 'extended' | null {
  const name = d.interfaces[ifName]?.accessGroup[dir];
  return name ? d.acls[name]?.type ?? null : null;
}
