// Data model for a simulated Cisco IOS device. The simulator changes this
// state, `show` commands print it, and lab checks inspect it.

export type DeviceKind = 'router' | 'switch';

export type SwitchportMode = 'access' | 'trunk' | 'dynamic auto' | 'dynamic desirable';
export type ChannelMode = 'active' | 'passive' | 'on' | 'desirable' | 'auto';
export type Violation = 'protect' | 'restrict' | 'shutdown';

export interface IfaceState {
  name: string; // canonical, e.g. "GigabitEthernet0/1"
  shutdown: boolean;
  description?: string;
  ip?: { addr: string; mask: string } | 'dhcp';
  ipv6?: string[];
  // switching
  mode?: SwitchportMode;
  accessVlan: number;
  nativeVlan: number;
  allowedVlans?: string; // "all" if undefined
  nonegotiate?: boolean;
  trunkEncap?: 'dot1q';
  portSecurity?: { enabled: boolean; max: number; violation: Violation; sticky: boolean };
  channelGroup?: { id: number; mode: ChannelMode };
  portfast?: boolean;
  bpduguard?: boolean;
  dhcpSnoopingTrust?: boolean;
  // routing
  encapsulation?: { vlan: number; native: boolean }; // router subinterfaces
  natSide?: 'inside' | 'outside';
  accessGroup: { in?: string; out?: string };
  helper: string[];
  ospf?: { pid: number; area: number };
  ospfCost?: number;
}

export interface StaticRoute {
  network: string;
  mask: string;
  nextHop: string; // IP or interface name
  ad: number;
}

export interface OspfProcess {
  pid: number;
  routerId?: string;
  networks: { network: string; wildcard: string; area: number }[];
  passive: string[];
  passiveDefault: boolean;
  defaultOriginate: boolean;
}

export interface AclEndpoint {
  any?: boolean;
  addr?: string;
  wildcard?: string; // "0.0.0.0" for host
  port?: number; // only for tcp/udp "eq"
}

export interface AclEntry {
  seq: number;
  action: 'permit' | 'deny';
  protocol?: 'ip' | 'tcp' | 'udp' | 'icmp'; // extended only
  src: AclEndpoint;
  dst?: AclEndpoint; // extended only
  remark?: string;
}

export interface Acl {
  name: string; // number or name
  type: 'standard' | 'extended';
  entries: AclEntry[];
}

export interface NatRule {
  kind: 'static' | 'dynamic';
  // static
  local?: string;
  global?: string;
  // dynamic
  acl?: string;
  pool?: string;
  iface?: string;
  overload?: boolean;
}

export interface DhcpPool {
  name: string;
  network?: { addr: string; mask: string };
  defaultRouter?: string;
  dns?: string;
  domain?: string;
}

export interface DeviceState {
  kind: DeviceKind;
  hostname: string;
  model: string;
  interfaces: Record<string, IfaceState>;
  /** Interfaces with a cable plugged in (to something powered on). */
  connected: string[];
  vlans: Record<number, { name: string }>;
  routes: StaticRoute[];
  ospf: OspfProcess[];
  acls: Record<string, Acl>;
  nat: { rules: NatRule[]; pools: Record<string, { start: string; end: string; mask: string }> };
  dhcp: { excluded: { start: string; end: string }[]; pools: Record<string, DhcpPool> };
  enableSecret?: string;
  enablePassword?: string;
  users: Record<string, { secret: string; privilege: number }>;
  domainName?: string;
  rsaKeyBits?: number;
  sshVersion?: 1 | 2;
  lines: Record<'con' | 'vty', { transport?: string; login?: 'local' | 'line'; password?: string; execTimeout?: string }>;
  servicePasswordEncryption: boolean;
  bannerMotd?: string;
  defaultGateway?: string;
  stpMode: 'pvst' | 'rapid-pvst';
  stpRootPrimary: number[];
  /** Bridge priority per VLAN, where it was changed from the default 32768. */
  stpPriority: Record<number, number>;
  dhcpSnooping: { enabled: boolean; vlans: string };
  ntpServers: string[];
  loggingHosts: string[];
  /** Least serious level sent to the syslog servers, 0 to 7. */
  loggingTrap?: number;
  ipv6Routing: boolean;
  ipv6Routes: { prefix: string; nextHop: string; ad: number }[];
  saved?: string; // startup-config text
}
