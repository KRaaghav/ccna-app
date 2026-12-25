// Reference tables for the toolbox. Written from scratch for this app.

import type { IconName } from '../components/ui/Icon';

export const TOOLS = [
  { id: 'subnet', icon: '🧮', title: 'Subnet calculator', body: 'Network, broadcast, hosts and masks for any IPv4/prefix' },
  { id: 'convert', icon: '🔢', title: 'Binary / decimal / hex', body: 'Convert numbers and IP addresses' },
  { id: 'wildcard', icon: '🃏', title: 'Wildcard mask', body: 'Mask ↔ wildcard, and what an ACL entry matches' },
  { id: 'ports', icon: '🔌', title: 'Ports & protocols', body: 'Search well-known ports' },
  { id: 'ad', icon: '🛣️', title: 'Admin distance', body: 'Which route source wins' },
  { id: 'cheatsheet', icon: '📋', title: 'Cheat sheet', body: 'Searchable IOS commands' },
] as const;

export const TOOL_ICONS: Record<string, IconName> = {
  subnet: 'calculator',
  convert: 'code',
  wildcard: 'puzzle',
  ports: 'server',
  ad: 'map',
  cheatsheet: 'document',
};

export interface PortInfo {
  port: string;
  name: string;
  transport: 'TCP' | 'UDP' | 'TCP/UDP' | 'IP';
  use: string;
}

export const PORTS: PortInfo[] = [
  { port: '20, 21', name: 'FTP', transport: 'TCP', use: 'File transfer (20 data, 21 control)' },
  { port: '22', name: 'SSH / SCP / SFTP', transport: 'TCP', use: 'Encrypted remote login and file copy' },
  { port: '23', name: 'Telnet', transport: 'TCP', use: 'Plain-text remote login (avoid)' },
  { port: '25', name: 'SMTP', transport: 'TCP', use: 'Sending email between servers' },
  { port: '49', name: 'TACACS+', transport: 'TCP', use: 'Cisco AAA, encrypts the whole payload' },
  { port: '53', name: 'DNS', transport: 'TCP/UDP', use: 'Name resolution (UDP queries, TCP zone transfers)' },
  { port: '67, 68', name: 'DHCP', transport: 'UDP', use: '67 server, 68 client' },
  { port: '69', name: 'TFTP', transport: 'UDP', use: 'Simple file transfer, no login' },
  { port: '80', name: 'HTTP', transport: 'TCP', use: 'Web' },
  { port: '110', name: 'POP3', transport: 'TCP', use: 'Download email' },
  { port: '123', name: 'NTP', transport: 'UDP', use: 'Time synchronization' },
  { port: '143', name: 'IMAP', transport: 'TCP', use: 'Email kept on the server' },
  { port: '161, 162', name: 'SNMP', transport: 'UDP', use: '161 polling the agent, 162 traps' },
  { port: '179', name: 'BGP', transport: 'TCP', use: 'Routing between autonomous systems' },
  { port: '389', name: 'LDAP', transport: 'TCP', use: 'Directory lookups' },
  { port: '443', name: 'HTTPS', transport: 'TCP', use: 'Encrypted web, REST APIs' },
  { port: '514', name: 'Syslog', transport: 'UDP', use: 'Sending log messages to a server' },
  { port: '830', name: 'NETCONF', transport: 'TCP', use: 'Network config over SSH' },
  { port: '1812, 1813', name: 'RADIUS', transport: 'UDP', use: 'AAA (auth, accounting); encrypts only the password' },
  { port: '3389', name: 'RDP', transport: 'TCP', use: 'Windows remote desktop' },
  { port: '5246, 5247', name: 'CAPWAP', transport: 'UDP', use: 'AP ↔ WLC control and data tunnels' },
  { port: 'Protocol 1', name: 'ICMP', transport: 'IP', use: 'Ping, traceroute, error messages' },
  { port: 'Protocol 6', name: 'TCP', transport: 'IP', use: 'Reliable transport' },
  { port: 'Protocol 17', name: 'UDP', transport: 'IP', use: 'Fast, connectionless transport' },
  { port: 'Protocol 50', name: 'ESP', transport: 'IP', use: 'IPsec encryption' },
  { port: 'Protocol 89', name: 'OSPF', transport: 'IP', use: 'OSPF runs directly over IP' },
];

export const ADMIN_DISTANCES: { source: string; ad: number }[] = [
  { source: 'Connected interface', ad: 0 },
  { source: 'Static route', ad: 1 },
  { source: 'EIGRP summary route', ad: 5 },
  { source: 'External BGP (eBGP)', ad: 20 },
  { source: 'Internal EIGRP', ad: 90 },
  { source: 'OSPF', ad: 110 },
  { source: 'IS-IS', ad: 115 },
  { source: 'RIP', ad: 120 },
  { source: 'External EIGRP', ad: 170 },
  { source: 'Internal BGP (iBGP)', ad: 200 },
  { source: 'Unknown / unreachable', ad: 255 },
];

export interface CheatEntry {
  topic: string;
  cmd: string;
  what: string;
}

export const CHEATSHEET: CheatEntry[] = [
  { topic: 'Basics', cmd: 'enable', what: 'User EXEC (>) → privileged EXEC (#)' },
  { topic: 'Basics', cmd: 'configure terminal', what: 'Enter global config mode' },
  { topic: 'Basics', cmd: 'hostname R1', what: 'Set the device name' },
  { topic: 'Basics', cmd: 'copy running-config startup-config', what: 'Save config (also: write memory)' },
  { topic: 'Basics', cmd: 'show running-config', what: 'View the active config' },
  { topic: 'Basics', cmd: 'do <command>', what: 'Run an EXEC command from config mode' },
  { topic: 'Interfaces', cmd: 'interface g0/0', what: 'Configure an interface' },
  { topic: 'Interfaces', cmd: 'ip address 10.0.0.1 255.255.255.0', what: 'Assign an IPv4 address' },
  { topic: 'Interfaces', cmd: 'no shutdown', what: 'Enable the interface (router ports start shut)' },
  { topic: 'Interfaces', cmd: 'show ip interface brief', what: 'IPs and up/down status for all interfaces' },
  { topic: 'Interfaces', cmd: 'description Link to R2', what: 'Label an interface' },
  { topic: 'VLANs', cmd: 'vlan 10 / name SALES', what: 'Create and name a VLAN' },
  { topic: 'VLANs', cmd: 'switchport mode access', what: 'Make a port an access port' },
  { topic: 'VLANs', cmd: 'switchport access vlan 10', what: 'Put an access port in VLAN 10' },
  { topic: 'VLANs', cmd: 'switchport mode trunk', what: 'Make a port an 802.1Q trunk' },
  { topic: 'VLANs', cmd: 'switchport trunk native vlan 99', what: 'Change the untagged VLAN' },
  { topic: 'VLANs', cmd: 'switchport trunk allowed vlan 10,20', what: 'Limit VLANs on a trunk' },
  { topic: 'VLANs', cmd: 'show vlan brief', what: 'VLANs and their access ports' },
  { topic: 'VLANs', cmd: 'show interfaces trunk', what: 'Trunk ports, native and allowed VLANs' },
  { topic: 'Inter-VLAN', cmd: 'interface g0/0.10 / encapsulation dot1Q 10', what: 'Router-on-a-stick subinterface' },
  { topic: 'Inter-VLAN', cmd: 'interface vlan 10 / ip address ...', what: 'SVI on a layer 3 switch' },
  { topic: 'STP', cmd: 'spanning-tree mode rapid-pvst', what: 'Use Rapid PVST+' },
  { topic: 'STP', cmd: 'spanning-tree vlan 10 root primary', what: 'Make this switch root for VLAN 10' },
  { topic: 'STP', cmd: 'spanning-tree portfast', what: 'Skip listening/learning on edge ports' },
  { topic: 'STP', cmd: 'spanning-tree bpduguard enable', what: 'Err-disable a portfast port that gets a BPDU' },
  { topic: 'EtherChannel', cmd: 'channel-group 1 mode active', what: 'LACP (active/passive); PAgP uses desirable/auto' },
  { topic: 'EtherChannel', cmd: 'show etherchannel summary', what: 'Bundle status and member flags' },
  { topic: 'Routing', cmd: 'ip route 10.2.0.0 255.255.0.0 10.0.0.2', what: 'Static route via next hop' },
  { topic: 'Routing', cmd: 'ip route 0.0.0.0 0.0.0.0 10.0.0.2', what: 'Default route' },
  { topic: 'Routing', cmd: 'ip route ... 10.0.0.6 130', what: 'Floating static (higher AD)' },
  { topic: 'Routing', cmd: 'show ip route', what: 'Routing table' },
  { topic: 'OSPF', cmd: 'router ospf 1', what: 'Start OSPF process 1' },
  { topic: 'OSPF', cmd: 'router-id 1.1.1.1', what: 'Set the router ID manually' },
  { topic: 'OSPF', cmd: 'network 10.0.0.0 0.0.0.255 area 0', what: 'Enable OSPF on matching interfaces' },
  { topic: 'OSPF', cmd: 'ip ospf 1 area 0', what: 'Enable OSPF directly on an interface' },
  { topic: 'OSPF', cmd: 'passive-interface g0/1', what: 'No hellos out a LAN interface' },
  { topic: 'OSPF', cmd: 'show ip ospf neighbor', what: 'Neighbor states (FULL, 2WAY)' },
  { topic: 'ACLs', cmd: 'access-list 10 permit 10.1.1.0 0.0.0.255', what: 'Standard ACL (source only)' },
  { topic: 'ACLs', cmd: 'access-list 100 deny tcp any host 10.2.2.2 eq 80', what: 'Extended ACL' },
  { topic: 'ACLs', cmd: 'ip access-list extended NAME', what: 'Named ACL' },
  { topic: 'ACLs', cmd: 'ip access-group 10 out', what: 'Apply an ACL to an interface' },
  { topic: 'NAT', cmd: 'ip nat inside / ip nat outside', what: 'Mark NAT interfaces' },
  { topic: 'NAT', cmd: 'ip nat inside source list 1 interface g0/1 overload', what: 'PAT using the interface IP' },
  { topic: 'NAT', cmd: 'ip nat inside source static 10.0.0.5 203.0.113.5', what: 'Static NAT' },
  { topic: 'NAT', cmd: 'show ip nat translations', what: 'Current translations' },
  { topic: 'DHCP', cmd: 'ip dhcp excluded-address A B', what: 'Reserve addresses' },
  { topic: 'DHCP', cmd: 'ip dhcp pool NAME', what: 'Create a pool (network, default-router, dns-server)' },
  { topic: 'DHCP', cmd: 'ip helper-address 10.0.0.10', what: 'DHCP relay on the client-facing interface' },
  { topic: 'Security', cmd: 'enable secret <pw>', what: 'Hashed privileged password' },
  { topic: 'Security', cmd: 'service password-encryption', what: 'Weakly hide plain-text passwords' },
  { topic: 'Security', cmd: 'switchport port-security maximum 2', what: 'Limit MACs per port' },
  { topic: 'Security', cmd: 'switchport port-security violation restrict', what: 'Drop + log violations' },
  { topic: 'Security', cmd: 'ip dhcp snooping / ip dhcp snooping trust', what: 'Block rogue DHCP servers' },
  { topic: 'SSH', cmd: 'ip domain-name lab.local', what: 'Needed to make RSA keys' },
  { topic: 'SSH', cmd: 'crypto key generate rsa modulus 2048', what: 'Create SSH keys' },
  { topic: 'SSH', cmd: 'ip ssh version 2', what: 'Only allow SSHv2' },
  { topic: 'SSH', cmd: 'line vty 0 4 / login local / transport input ssh', what: 'SSH-only remote access' },
  { topic: 'Services', cmd: 'ntp server 10.0.0.1', what: 'Sync the clock' },
  { topic: 'Services', cmd: 'logging host 10.0.0.50', what: 'Send logs to a syslog server' },
  { topic: 'IPv6', cmd: 'ipv6 unicast-routing', what: 'Let the router forward IPv6' },
  { topic: 'IPv6', cmd: 'ipv6 address 2001:db8:1::1/64', what: 'Assign an IPv6 address' },
  { topic: 'IPv6', cmd: 'ipv6 address 2001:db8:1::/64 eui-64', what: 'Interface ID from the MAC' },
];
