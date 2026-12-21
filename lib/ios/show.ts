// Output for show commands and the running-config, formatted like real IOS.

import { maskToPrefix } from '../subnet';
import { aclEntryText } from './acl';
import { connectedRoutes, ifaceStatus, isPhysical, isUp, ospfInterfaces, ospfRouterId } from './device';
import { compareIfNames, shortIfName } from './ifnames';
import { DeviceState, IfaceState } from './types';

const pad = (s: string, n: number) => (s.length >= n ? s + ' ' : s + ' '.repeat(n - s.length));

const sortedIfaces = (d: DeviceState) => Object.values(d.interfaces).sort((a, b) => compareIfNames(a.name, b.name));

export function showIpIntBrief(d: DeviceState): string[] {
  const out = [pad('Interface', 23) + pad('IP-Address', 16) + 'OK? Method Status                Protocol'];
  for (const i of sortedIfaces(d)) {
    const st = ifaceStatus(d, i);
    const ip = i.ip === 'dhcp' ? 'unassigned' : i.ip?.addr ?? 'unassigned';
    const method = i.ip === 'dhcp' ? 'DHCP' : i.ip ? 'manual' : 'unset';
    out.push(pad(i.name, 23) + pad(ip, 16) + 'YES ' + pad(method, 7) + pad(st.status, 22) + st.protocol);
  }
  return out;
}

function vlanPorts(d: DeviceState, vlan: number): string[] {
  return sortedIfaces(d)
    .filter((i) => isPhysical(i) && i.mode !== 'trunk' && i.accessVlan === vlan && !i.channelGroup)
    .map((i) => shortIfName(i.name));
}

export function showVlanBrief(d: DeviceState): string[] {
  if (d.kind !== 'switch') return ['% Invalid input detected at \'^\' marker.'];
  const out = [
    'VLAN Name                             Status    Ports',
    '---- -------------------------------- --------- -------------------------------',
  ];
  const ids = Object.keys(d.vlans).map(Number).sort((a, b) => a - b);
  for (const id of ids) {
    const ports = vlanPorts(d, id);
    const head = pad(String(id), 5) + pad(d.vlans[id].name, 33) + pad('active', 10);
    if (ports.length === 0) out.push(head.trimEnd());
    for (let k = 0; k < ports.length; k += 4) {
      const chunk = ports.slice(k, k + 4).join(', ');
      out.push(k === 0 ? head + chunk : ' '.repeat(48) + chunk);
    }
  }
  for (const [id, name] of [[1002, 'fddi-default'], [1003, 'token-ring-default'], [1004, 'fddinet-default'], [1005, 'trnet-default']] as const) {
    out.push(pad(String(id), 5) + pad(name, 33) + 'act/unsup');
  }
  return out;
}

export function showInterfacesTrunk(d: DeviceState): string[] {
  const trunks = sortedIfaces(d).filter((i) => i.mode === 'trunk' && isUp(d, i.name));
  if (!trunks.length) return [];
  const out = ['', 'Port        Mode             Encapsulation  Status        Native vlan'];
  for (const t of trunks) out.push(pad(shortIfName(t.name), 12) + pad('on', 17) + pad('802.1q', 15) + pad('trunking', 14) + t.nativeVlan);
  out.push('', 'Port        Vlans allowed on trunk');
  for (const t of trunks) out.push(pad(shortIfName(t.name), 12) + (t.allowedVlans ?? '1-4094'));
  return out;
}

export function showIpRoute(d: DeviceState): string[] {
  const out = [
    'Codes: L - local, C - connected, S - static, O - OSPF, * - candidate default',
    '',
  ];
  const def = d.routes.find((r) => r.network === '0.0.0.0' && r.mask === '0.0.0.0');
  out.push(def ? `Gateway of last resort is ${def.nextHop} to network 0.0.0.0` : 'Gateway of last resort is not set', '');
  const lines: { key: string; text: string }[] = [];
  for (const c of connectedRoutes(d)) {
    lines.push({ key: c.network, text: `C        ${c.network}/${c.prefix} is directly connected, ${c.iface}` });
    lines.push({ key: c.addr, text: `L        ${c.addr}/32 is directly connected, ${c.iface}` });
  }
  for (const r of d.routes) {
    const isDefault = r.network === '0.0.0.0' && r.mask === '0.0.0.0';
    const via = /^\d/.test(r.nextHop) ? `via ${r.nextHop}` : `is directly connected, ${r.nextHop}`;
    lines.push({ key: r.network, text: `${isDefault ? 'S*' : 'S '}       ${r.network}/${maskToPrefix(r.mask)} [${r.ad}/0] ${via}` });
  }
  lines.sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }));
  if (d.ospf.length) lines.push({ key: '~', text: '(OSPF routes appear once neighbors are learned on a real network)' });
  return [...out, ...lines.map((l) => l.text)];
}

export function showAccessLists(d: DeviceState): string[] {
  const out: string[] = [];
  for (const acl of Object.values(d.acls)) {
    out.push(`${acl.type === 'standard' ? 'Standard' : 'Extended'} IP access list ${acl.name}`);
    for (const e of acl.entries) out.push(`    ${e.seq} ${aclEntryText(e)}`);
    if (!acl.entries.length) out.push('    (no entries)');
  }
  return out;
}

export function showEtherchannelSummary(d: DeviceState): string[] {
  const groups = new Map<number, IfaceState[]>();
  for (const i of sortedIfaces(d)) if (i.channelGroup) groups.set(i.channelGroup.id, [...(groups.get(i.channelGroup.id) ?? []), i]);
  const out = [
    'Flags:  D - down        P - bundled in port-channel',
    '        S - Layer2      U - in use',
    '',
    `Number of channel-groups in use: ${groups.size}`,
    '',
    'Group  Port-channel  Protocol    Ports',
    '------+-------------+-----------+-----------------------------------------------',
  ];
  for (const [id, members] of groups) {
    const mode = members[0].channelGroup!.mode;
    const proto = mode === 'active' || mode === 'passive' ? 'LACP' : mode === 'on' ? '-' : 'PAgP';
    const up = members.some((m) => isUp(d, m.name));
    const ports = members.map((m) => `${shortIfName(m.name)}(${isUp(d, m.name) ? 'P' : 'D'})`).join(' ');
    out.push(pad(String(id), 7) + pad(`Po${id}(${up ? 'SU' : 'SD'})`, 14) + pad(proto, 12) + ports);
  }
  return out;
}

export function showPortSecurity(d: DeviceState, iface?: string): string[] {
  if (iface) {
    const i = d.interfaces[iface];
    if (!i) return ['% Invalid interface'];
    const ps = i.portSecurity;
    return [
      `Port Security              : ${ps?.enabled ? 'Enabled' : 'Disabled'}`,
      `Port Status                : ${ps?.enabled ? (isUp(d, i.name) ? 'Secure-up' : 'Secure-down') : 'Secure-down'}`,
      `Violation Mode             : ${ps?.violation ?? 'shutdown'}`,
      `Maximum MAC Addresses      : ${ps?.max ?? 1}`,
      `Sticky MAC Addresses       : ${ps?.sticky ? 'enabled' : '0'}`,
      'Security Violation Count   : 0',
    ];
  }
  const out = ['Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action', '                (Count)       (Count)          (Count)'];
  for (const i of sortedIfaces(d)) {
    if (i.portSecurity?.enabled) out.push(pad(shortIfName(i.name), 13) + pad(String(i.portSecurity.max), 15) + pad('0', 13) + pad('0', 19) + i.portSecurity.violation[0].toUpperCase() + i.portSecurity.violation.slice(1));
  }
  return out;
}

export function showIpOspf(d: DeviceState): string[] {
  if (!d.ospf.length) return ['%OSPF: No router process is configured'];
  const out: string[] = [];
  for (const p of d.ospf) {
    out.push(` Routing Process "ospf ${p.pid}" with ID ${ospfRouterId(d, p.pid) ?? '0.0.0.0'}`);
    const ifs = ospfInterfaces(d, p.pid);
    out.push(` Number of interfaces in this process: ${ifs.length}`);
    for (const i of ifs) out.push(`   ${pad(shortIfName(i.iface), 12)} area ${i.area}${p.passive.includes(i.iface) || p.passiveDefault ? ' (passive)' : ''}`);
  }
  return out;
}

export function showIpProtocols(d: DeviceState): string[] {
  if (!d.ospf.length) return [];
  const out: string[] = [];
  for (const p of d.ospf) {
    out.push(`Routing Protocol is "ospf ${p.pid}"`, `  Router ID ${ospfRouterId(d, p.pid) ?? '0.0.0.0'}`, '  Routing for Networks:');
    for (const n of p.networks) out.push(`    ${n.network} ${n.wildcard} area ${n.area}`);
    if (p.passive.length) out.push('  Passive Interface(s):', ...p.passive.map((i) => `    ${i}`));
    out.push('  Distance: (default is 110)');
  }
  return out;
}

export function showIpDhcpPool(d: DeviceState): string[] {
  const out: string[] = [];
  for (const p of Object.values(d.dhcp.pools)) {
    out.push(`Pool ${p.name} :`);
    out.push(` Network               : ${p.network ? `${p.network.addr} / ${p.network.mask}` : 'not set'}`);
    out.push(` Default router        : ${p.defaultRouter ?? 'not set'}`);
    out.push(` DNS server            : ${p.dns ?? 'not set'}`);
  }
  return out.length ? out : ['(no DHCP pools configured)'];
}

export function showIpNatTranslations(d: DeviceState): string[] {
  const out = ['Pro Inside global      Inside local       Outside local      Outside global'];
  for (const r of d.nat.rules) if (r.kind === 'static') out.push(`--- ${pad(r.global!, 19)}${pad(r.local!, 19)}---                ---`);
  return out;
}

export function showIpSsh(d: DeviceState): string[] {
  return d.rsaKeyBits
    ? [`SSH Enabled - version ${d.sshVersion === 2 ? '2.0' : '1.99'}`, 'Authentication timeout: 120 secs; Authentication retries: 3']
    : ['SSH Disabled - version 1.99', '%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).'];
}

export function showInterfacesStatus(d: DeviceState): string[] {
  const out = ['Port      Name               Status       Vlan       Duplex  Speed Type'];
  for (const i of sortedIfaces(d).filter(isPhysical)) {
    const st = ifaceStatus(d, i);
    const status = st.status === 'administratively down' ? 'disabled' : st.status === 'up' ? 'connected' : 'notconnect';
    const vlan = i.mode === 'trunk' ? 'trunk' : String(i.accessVlan);
    out.push(pad(shortIfName(i.name), 10) + pad(i.description ?? '', 19) + pad(status, 13) + pad(vlan, 11) + pad('auto', 8) + pad('auto', 6) + '10/100BaseTX');
  }
  return out;
}

export function showVersion(d: DeviceState): string[] {
  return [
    `Cisco IOS Software (simulated), ${d.kind === 'router' ? 'ISR Software' : 'C2960 Software'}`,
    'This is a practice simulator inside the Uplink study app.',
    '',
    `${d.hostname} uptime is 1 hour, 4 minutes`,
    `cisco ${d.model} processor with 1048576K bytes of memory.`,
  ];
}

// ---------- running-config ----------

function ifaceConfig(d: DeviceState, i: IfaceState): string[] {
  const out = [`interface ${i.name}`];
  if (i.description) out.push(` description ${i.description}`);
  if (i.encapsulation) out.push(` encapsulation dot1Q ${i.encapsulation.vlan}${i.encapsulation.native ? ' native' : ''}`);
  if (i.trunkEncap) out.push(' switchport trunk encapsulation dot1q');
  if (i.mode === 'access' || (i.accessVlan !== 1 && i.mode !== 'trunk')) {
    if (i.accessVlan !== 1) out.push(` switchport access vlan ${i.accessVlan}`);
  }
  if (i.nativeVlan !== 1) out.push(` switchport trunk native vlan ${i.nativeVlan}`);
  if (i.allowedVlans) out.push(` switchport trunk allowed vlan ${i.allowedVlans}`);
  if (i.mode) out.push(` switchport mode ${i.mode}`);
  if (i.nonegotiate) out.push(' switchport nonegotiate');
  if (i.portSecurity?.enabled) {
    if (i.portSecurity.max !== 1) out.push(` switchport port-security maximum ${i.portSecurity.max}`);
    if (i.portSecurity.violation !== 'shutdown') out.push(` switchport port-security violation ${i.portSecurity.violation}`);
    if (i.portSecurity.sticky) out.push(' switchport port-security mac-address sticky');
    out.push(' switchport port-security');
  }
  if (i.ip === 'dhcp') out.push(' ip address dhcp');
  else if (i.ip) out.push(` ip address ${i.ip.addr} ${i.ip.mask}`);
  else if (d.kind === 'router' || i.name.startsWith('Vlan')) out.push(' no ip address');
  for (const h of i.helper) out.push(` ip helper-address ${h}`);
  if (i.accessGroup.in) out.push(` ip access-group ${i.accessGroup.in} in`);
  if (i.accessGroup.out) out.push(` ip access-group ${i.accessGroup.out} out`);
  if (i.natSide) out.push(` ip nat ${i.natSide}`);
  if (i.ospf) out.push(` ip ospf ${i.ospf.pid} area ${i.ospf.area}`);
  if (i.ospfCost) out.push(` ip ospf cost ${i.ospfCost}`);
  for (const v6 of i.ipv6 ?? []) out.push(` ipv6 address ${v6}`);
  if (i.channelGroup) out.push(` channel-group ${i.channelGroup.id} mode ${i.channelGroup.mode}`);
  if (i.portfast) out.push(' spanning-tree portfast');
  if (i.bpduguard) out.push(' spanning-tree bpduguard enable');
  if (i.dhcpSnoopingTrust) out.push(' ip dhcp snooping trust');
  if (i.shutdown) out.push(' shutdown');
  out.push('!');
  return out;
}

export function runningConfig(d: DeviceState): string[] {
  const out = ['Building configuration...', '', 'Current configuration:', '!', 'version 15.2'];
  if (d.servicePasswordEncryption) out.push('service password-encryption');
  out.push('!', `hostname ${d.hostname}`, '!');
  if (d.enableSecret) out.push('enable secret 9 $9$hidden$hash');
  if (d.enablePassword) out.push(`enable password ${d.servicePasswordEncryption ? '7 0822455D0A16' : d.enablePassword}`);
  for (const [name, u] of Object.entries(d.users)) out.push(`username ${name}${u.privilege !== 1 ? ` privilege ${u.privilege}` : ''} secret 9 $9$hidden$hash`);
  if (d.domainName) out.push(`ip domain-name ${d.domainName}`);
  for (const e of d.dhcp.excluded) out.push(`ip dhcp excluded-address ${e.start}${e.end !== e.start ? ` ${e.end}` : ''}`);
  for (const p of Object.values(d.dhcp.pools)) {
    out.push('!', `ip dhcp pool ${p.name}`);
    if (p.network) out.push(` network ${p.network.addr} ${p.network.mask}`);
    if (p.defaultRouter) out.push(` default-router ${p.defaultRouter}`);
    if (p.dns) out.push(` dns-server ${p.dns}`);
    if (p.domain) out.push(` domain-name ${p.domain}`);
  }
  if (d.dhcpSnooping.enabled) {
    if (d.dhcpSnooping.vlans) out.push(`ip dhcp snooping vlan ${d.dhcpSnooping.vlans}`);
    out.push('ip dhcp snooping');
  }
  if (d.ipv6Routing) out.push('ipv6 unicast-routing');
  if (d.sshVersion) out.push(`ip ssh version ${d.sshVersion}`);
  if (d.kind === 'switch') {
    out.push('!', `spanning-tree mode ${d.stpMode}`);
    for (const v of d.stpRootPrimary) out.push(`spanning-tree vlan ${v} root primary`);
    const vlanIds = Object.keys(d.vlans).map(Number).filter((v) => v !== 1).sort((a, b) => a - b);
    for (const v of vlanIds) out.push('!', `vlan ${v}`, ` name ${d.vlans[v].name}`);
  }
  out.push('!');
  for (const i of sortedIfaces(d)) out.push(...ifaceConfig(d, i));
  for (const p of d.ospf) {
    out.push(`router ospf ${p.pid}`);
    if (p.routerId) out.push(` router-id ${p.routerId}`);
    if (p.passiveDefault) out.push(' passive-interface default');
    for (const pi of p.passive) out.push(` passive-interface ${pi}`);
    for (const n of p.networks) out.push(` network ${n.network} ${n.wildcard} area ${n.area}`);
    if (p.defaultOriginate) out.push(' default-information originate');
    out.push('!');
  }
  for (const [name, pool] of Object.entries(d.nat.pools)) out.push(`ip nat pool ${name} ${pool.start} ${pool.end} netmask ${pool.mask}`);
  for (const r of d.nat.rules) {
    if (r.kind === 'static') out.push(`ip nat inside source static ${r.local} ${r.global}`);
    else out.push(`ip nat inside source list ${r.acl} ${r.iface ? `interface ${r.iface}` : `pool ${r.pool}`}${r.overload ? ' overload' : ''}`);
  }
  if (d.defaultGateway) out.push(`ip default-gateway ${d.defaultGateway}`);
  for (const r of d.routes) out.push(`ip route ${r.network} ${r.mask} ${r.nextHop}${r.ad !== 1 ? ` ${r.ad}` : ''}`);
  for (const acl of Object.values(d.acls)) {
    if (/^\d+$/.test(acl.name)) {
      for (const e of acl.entries) out.push(`access-list ${acl.name} ${aclEntryText(e)}`);
    } else {
      out.push(`ip access-list ${acl.type} ${acl.name}`);
      for (const e of acl.entries) out.push(` ${aclEntryText(e)}`);
    }
  }
  for (const s of d.ntpServers) out.push(`ntp server ${s}`);
  for (const h of d.loggingHosts) out.push(`logging host ${h}`);
  if (d.bannerMotd) out.push(`banner motd ^C${d.bannerMotd}^C`);
  out.push('!');
  for (const [key, label] of [['con', 'line con 0'], ['vty', 'line vty 0 4']] as const) {
    const l = d.lines[key];
    out.push(label);
    if (l.execTimeout) out.push(` exec-timeout ${l.execTimeout}`);
    if (l.password) out.push(` password ${d.servicePasswordEncryption ? '7 0822455D0A16' : l.password}`);
    if (l.login === 'local') out.push(' login local');
    else if (l.login === 'line') out.push(' login');
    if (l.transport) out.push(` transport input ${l.transport}`);
  }
  out.push('!', 'end');
  return out;
}
