// The study map: 6 exam sections, each split into topics with key points,
// a quick check (questions whose `subtopic` equals the topic title), and links
// to related labs and flashcard decks. All text is original.

import { FlashDeck, Topic } from '../lib/types';

export interface StudyTopic {
  id: string;
  section: Topic;
  title: string;
  summary: string;
  keyPoints: string[];
  labs?: string[];
  deck?: FlashDeck;
}

export interface Section {
  id: Topic;
  title: string;
  weight: number;
  blurb: string;
  icon: 'globe' | 'swap' | 'map' | 'server' | 'shield' | 'code';
}

export const SECTIONS: Section[] = [
  { id: 1, title: 'Network Fundamentals', weight: 0.2, icon: 'globe', blurb: 'Devices, cabling, OSI/TCP-IP, IPv4 and IPv6 addressing, wireless and switching basics.' },
  { id: 2, title: 'Network Access', weight: 0.2, icon: 'swap', blurb: 'VLANs, trunks, CDP/LLDP, EtherChannel, spanning tree, wireless architectures and management access.' },
  { id: 3, title: 'IP Connectivity', weight: 0.25, icon: 'map', blurb: 'Routing tables, forwarding decisions, static routes, OSPFv2 and first hop redundancy.' },
  { id: 4, title: 'IP Services', weight: 0.1, icon: 'server', blurb: 'NAT, NTP, DHCP, DNS, SNMP, syslog, QoS and file transfer.' },
  { id: 5, title: 'Security Fundamentals', weight: 0.15, icon: 'shield', blurb: 'Threats, passwords, AAA, VPNs, ACLs, Layer 2 security and wireless security.' },
  { id: 6, title: 'Automation and Programmability', weight: 0.1, icon: 'code', blurb: 'Automation and AI, controllers and SDN, REST APIs, config management and JSON.' },
];

export const TOPICS_MAP: StudyTopic[] = [
  // ---------- 1. Network Fundamentals ----------
  {
    id: '1-components',
    section: 1,
    title: 'Network components',
    summary: 'What each box in a network does.',
    keyPoints: [
      'Routers connect different IP networks and choose paths using a routing table (Layer 3).',
      'Layer 2 switches forward frames by MAC address inside one network; Layer 3 switches can also route between VLANs.',
      'Firewalls and IPS devices inspect traffic and block what policy doesn’t allow; a next-generation firewall can also identify applications.',
      'Lightweight access points are managed by a wireless LAN controller (WLC). PoE lets a switch power APs, phones and cameras over the Ethernet cable.',
    ],

    deck: 'terms',
  },
  {
    id: '1-topologies',
    section: 1,
    title: 'Topologies & cabling',
    summary: 'Network designs and the physical layer.',
    keyPoints: [
      'Three-tier campus = access, distribution and core. Two-tier (collapsed core) merges distribution and core.',
      'Spine-leaf (data centers): every leaf connects to every spine, so any two servers are the same number of hops apart.',
      'Multimode fiber uses LEDs/VCSELs for shorter runs; single-mode uses lasers and a thinner core for long distances.',
      'A duplex mismatch causes late collisions and poor performance; CRC errors usually point to a bad cable or interference.',
    ],

    deck: 'terms',
  },
  {
    id: '1-tcpip',
    section: 1,
    title: 'TCP, UDP & the OSI model',
    summary: 'How data is packaged and delivered.',
    keyPoints: [
      'OSI layers (bottom up): Physical, Data Link, Network, Transport, Session, Presentation, Application.',
      'TCP is connection-oriented: three-way handshake, sequencing, acknowledgments, retransmission and windowing.',
      'UDP is connectionless and has less overhead. It suits voice, video, DNS queries and DHCP.',
      'Port numbers let one host run many applications at once; the source port is usually a random high number.',
    ],
    deck: 'osi',
  },
  {
    id: '1-ipv4',
    section: 1,
    title: 'IPv4 addressing & subnetting',
    summary: 'Private ranges, masks and subnet math.',
    keyPoints: [
      'Private (RFC 1918): 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16. These aren’t routed on the internet, so NAT is needed.',
      'Usable hosts = 2^(host bits) − 2. A /30 gives 2 hosts; a /31 is allowed on point-to-point links.',
      'Block size = 256 − the mask value in the interesting octet. Networks start at multiples of the block size.',
      '127.0.0.0/8 is loopback and 169.254.0.0/16 is APIPA (link-local, when DHCP fails).',
    ],

    deck: 'subnetting',
  },
  {
    id: '1-ipv6',
    section: 1,
    title: 'IPv6',
    summary: 'Address types, shortening and EUI-64.',
    keyPoints: [
      'Shorten by dropping leading zeros in each group, and replace one run of all-zero groups with ::.',
      'Global unicast is 2000::/3, unique local FC00::/7, link-local FE80::/10 and multicast FF00::/8.',
      'IPv6 has no broadcast. It uses multicast instead (FF02::1 all nodes, FF02::2 all routers).',
      'EUI-64 splits the MAC, inserts FFFE in the middle and flips the 7th bit to make a 64-bit interface ID.',
    ],

    deck: 'ipv6',
    labs: ['ipv6'],
  },
  {
    id: '1-wireless',
    section: 1,
    title: 'Wireless & virtualization',
    summary: 'RF basics, SSIDs, VMs, containers and VRFs.',
    keyPoints: [
      'In 2.4 GHz only channels 1, 6 and 11 don’t overlap. 5 GHz has many more non-overlapping channels.',
      'An SSID is the network name. One AP can broadcast several SSIDs, each usually mapped to its own VLAN.',
      'A hypervisor runs virtual machines, each with its own OS. Containers share the host OS kernel and are lighter.',
      'VRFs split one router into separate routing tables, so the same subnet can exist in two VRFs without conflict.',
    ],

    deck: 'wireless',
  },
  {
    id: '1-switching',
    section: 1,
    title: 'Switching concepts',
    summary: 'How a switch learns and forwards.',
    keyPoints: [
      'A switch learns by recording the source MAC of each frame and the port it came in on.',
      'Known unicast goes out one port. Unknown unicast and broadcasts are flooded within the VLAN.',
      'Dynamic MAC entries age out after inactivity (300 seconds by default on Cisco switches).',
      'Each switch port is its own collision domain; the whole VLAN is one broadcast domain.',
    ],

    deck: 'switching',
  },
  // ---------- 2. Network Access ----------
  {
    id: '2-vlans',
    section: 2,
    title: 'VLANs',
    summary: 'Splitting a switch into separate networks.',
    keyPoints: [
      'Each VLAN is its own broadcast domain and normally its own IP subnet.',
      'Access port: "switchport mode access" + "switchport access vlan X". It carries one VLAN untagged.',
      'A voice VLAN lets one access port carry an IP phone’s tagged traffic and a PC’s untagged traffic.',
      'Traffic between VLANs needs a router or Layer 3 switch (inter-VLAN routing).',
    ],
    labs: ['vlans-trunk', 'router-on-a-stick'],

    deck: 'switching',
  },
  {
    id: '2-trunking',
    section: 2,
    title: 'Trunking & DTP',
    summary: 'Carrying many VLANs over one link.',
    keyPoints: [
      '802.1Q inserts a 4-byte tag with a 12-bit VLAN ID; the native VLAN is sent untagged.',
      'The native VLAN must match on both ends, or traffic leaks between VLANs and CDP reports a mismatch.',
      'DTP negotiates trunking: dynamic auto + dynamic auto stays an access port; desirable + auto forms a trunk.',
      'Best practice: hard-code "switchport mode trunk", add "switchport nonegotiate", and prune allowed VLANs.',
    ],
    labs: ['vlans-trunk'],

    deck: 'switching',
  },
  {
    id: '2-discovery',
    section: 2,
    title: 'CDP & LLDP',
    summary: 'Finding out what’s connected.',
    keyPoints: [
      'CDP is Cisco-proprietary and on by default; LLDP is the IEEE 802.1AB standard and is usually off by default on Cisco gear.',
      '"show cdp neighbors detail" shows the neighbor’s IP address, platform and IOS version.',
      'Disable CDP on ports facing untrusted networks: it reveals device details to anyone listening.',
      'LLDP is enabled globally with "lldp run"; CDP is turned off globally with "no cdp run".',
    ],

    deck: 'switching',
  },
  {
    id: '2-etherchannel',
    section: 2,
    title: 'EtherChannel',
    summary: 'Bundling links into one logical link.',
    keyPoints: [
      'EtherChannel bundles up to 8 active links into one Port-channel; STP sees it as a single link.',
      'LACP (open): active/passive. PAgP (Cisco): desirable/auto. "on" means no negotiation.',
      'Members must match: speed, duplex, access VLAN or trunk settings, and allowed VLANs.',
      'Traffic is load-balanced per flow (for example by source/destination MAC or IP), not per packet.',
    ],
    labs: ['etherchannel'],

    deck: 'switching',
  },
  {
    id: '2-stp',
    section: 2,
    title: 'Spanning Tree',
    summary: 'Loop prevention and port roles.',
    keyPoints: [
      'The root bridge has the lowest bridge ID (priority, then MAC). The default priority is 32768 plus the VLAN number.',
      'Each non-root switch picks one root port (lowest cost to root); each segment gets one designated port.',
      'Rapid PVST+ port roles: root, designated, alternate and backup. States: discarding, learning, forwarding.',
      'PortFast skips listening/learning on edge ports; BPDU Guard err-disables a PortFast port that receives a BPDU.',
    ],

    deck: 'switching',
    labs: ['spanning-tree'],
  },
  {
    id: '2-wlan',
    section: 2,
    title: 'Wireless architectures',
    summary: 'Autonomous, lightweight and cloud APs.',
    keyPoints: [
      'Autonomous APs are configured one by one. Lightweight APs are managed centrally by a WLC.',
      'Split-MAC: real-time functions stay on the AP, management moves to the WLC over CAPWAP (UDP 5246 control, 5247 data).',
      'AP modes include local (serves clients), monitor, FlexConnect (switches locally if the WLC link fails), sniffer and bridge.',
      'WLC physical ports can be bundled with LAG; WLANs map an SSID to a dynamic interface (VLAN).',
    ],

    deck: 'wireless',
  },
  {
    id: '2-mgmt',
    section: 2,
    title: 'Management access',
    summary: 'Ways to reach and manage devices.',
    keyPoints: [
      'The console is out-of-band, local and works even with no IP configuration.',
      'Telnet (TCP 23) is plain text; SSH (TCP 22) encrypts the session. Always prefer SSH.',
      'HTTP/HTTPS give a web GUI. Disable HTTP and keep only HTTPS if you need the GUI.',
      'TACACS+ (TCP 49) and RADIUS (UDP 1812/1813) centralize login checks for many devices.',
    ],
    labs: ['first-setup', 'ssh'],

    deck: 'ports',
  },
  // ---------- 3. IP Connectivity ----------
  {
    id: '3-table',
    section: 3,
    title: 'Routing table',
    summary: 'Reading "show ip route".',
    keyPoints: [
      'Codes: C connected, L local (/32 of the interface IP), S static, O OSPF, D EIGRP, * candidate default.',
      'In [110/20], 110 is the administrative distance and 20 is the metric.',
      'The gateway of last resort is the next hop of the default route (0.0.0.0/0).',
      'Lower AD is more trusted: connected 0, static 1, eBGP 20, EIGRP 90, OSPF 110, RIP 120.',
    ],
    deck: 'ad',
  },
  {
    id: '3-forwarding',
    section: 3,
    title: 'Forwarding decisions',
    summary: 'How a router picks the route.',
    keyPoints: [
      '1st: longest prefix match. The most specific route always wins.',
      '2nd: for the same prefix from different sources, the lowest administrative distance wins.',
      '3rd: for the same prefix from the same protocol, the lowest metric wins (equal metrics can load-balance).',
      'If nothing matches and there’s no default route, the packet is dropped.',
    ],

    deck: 'routing',
  },
  {
    id: '3-static',
    section: 3,
    title: 'Static routing',
    summary: 'Default, network, host and floating routes.',
    keyPoints: [
      'Network route: "ip route 10.2.0.0 255.255.0.0 10.0.0.2". Host route: /32 (mask 255.255.255.255).',
      'Default route: "ip route 0.0.0.0 0.0.0.0 <next-hop>". The IPv6 version is "ipv6 route ::/0 <next-hop>".',
      'A floating static route gets a higher AD so it only appears in the table if the primary route disappears.',
      'Pointing a route at a multi-access exit interface without a next hop relies on proxy ARP, so use a next-hop IP.',
    ],
    labs: ['static-routes'],

    deck: 'routing',
  },
  {
    id: '3-ospf',
    section: 3,
    title: 'OSPFv2',
    summary: 'Single-area OSPF in depth.',
    keyPoints: [
      'Neighbors must match: area, hello/dead timers, subnet/mask, authentication, MTU and stub flags. Router IDs must be unique.',
      'Router ID: manual router-id first, then the highest loopback IP, then the highest active interface IP.',
      'On broadcast (Ethernet) networks a DR/BDR is elected: highest priority, then highest RID. Priority 0 never becomes DR.',
      'Default timers on Ethernet: hello 10 seconds, dead 40 seconds. Cost = reference bandwidth (100 Mbps) / interface bandwidth.',
    ],
    labs: ['ospf'],

    deck: 'routing',
  },
  {
    id: '3-fhrp',
    section: 3,
    title: 'First hop redundancy',
    summary: 'HSRP, VRRP and GLBP.',
    keyPoints: [
      'FHRPs share a virtual IP and virtual MAC so hosts keep the same default gateway if a router fails.',
      'HSRP (Cisco): active/standby; the highest priority (default 100) wins; preempt lets a better router take back the role.',
      'VRRP (open standard): master/backup.',
      'GLBP (Cisco) load-balances across several gateways using multiple virtual MACs.',
    ],

    deck: 'routing',
  },
  // ---------- 4. IP Services ----------
  {
    id: '4-nat',
    section: 4,
    title: 'NAT',
    summary: 'Static NAT, dynamic NAT and PAT.',
    keyPoints: [
      'Inside local = the host’s private IP. Inside global = the public IP it is translated to.',
      'Static NAT is a permanent 1:1 mapping (good for servers). Dynamic NAT uses a pool, one address per host.',
      'PAT (overload) shares one public IP among many hosts by tracking port numbers.',
      'Mark interfaces with "ip nat inside" / "ip nat outside"; verify with "show ip nat translations".',
    ],
    labs: ['nat-pat'],

    deck: 'services',
  },
  {
    id: '4-ntp',
    section: 4,
    title: 'NTP',
    summary: 'Keeping clocks in sync.',
    keyPoints: [
      'Accurate time matters for logs, certificates and troubleshooting across devices.',
      'NTP uses UDP 123. A lower stratum is closer to the reference clock (stratum 0).',
      '"ntp server <ip>" makes a device a client; a device that syncs can also serve time to others.',
      '"show ntp status" and "show ntp associations" verify synchronization.',
    ],

    deck: 'services',
    labs: ['ntp-syslog'],
  },
  {
    id: '4-dhcp-dns',
    section: 4,
    title: 'DHCP & DNS',
    summary: 'Automatic addressing and name resolution.',
    keyPoints: [
      'DHCP DORA: Discover, Offer, Request, Acknowledge. The client uses UDP 68 and the server UDP 67.',
      'A router can be a DHCP server (pools plus excluded addresses) or a relay with "ip helper-address".',
      'DNS resolves names to IPs: A records for IPv4, AAAA for IPv6, PTR for reverse lookups.',
      'DNS queries normally use UDP 53; zone transfers and large responses use TCP 53.',
    ],
    labs: ['dhcp'],

    deck: 'services',
  },
  {
    id: '4-snmp-syslog',
    section: 4,
    title: 'SNMP & Syslog',
    summary: 'Monitoring and logging.',
    keyPoints: [
      'SNMP managers poll agents (UDP 161); agents send traps or informs to the manager (UDP 162).',
      'The MIB is the database of variables (OIDs) the agent exposes. SNMPv3 adds authentication and encryption.',
      'Syslog severity runs 0 (Emergency) to 7 (Debugging); a lower number is more severe.',
      '"logging host <ip>" sends logs to a server. "logging trap <level>" sets the most detailed level sent.',
    ],

    deck: 'services',
    labs: ['ntp-syslog'],
  },
  {
    id: '4-qos',
    section: 4,
    title: 'QoS',
    summary: 'Prioritizing traffic.',
    keyPoints: [
      'QoS manages bandwidth, delay, jitter and loss. Voice needs low delay and jitter.',
      'Classify and mark traffic as close to the source as possible (DSCP in the IP header, CoS in the 802.1Q tag).',
      'EF (DSCP 46) is for voice. Low-latency queuing (LLQ) gives it a strict-priority queue.',
      'Policing drops or re-marks excess traffic; shaping buffers it to smooth the rate.',
    ],

    deck: 'services',
  },
  {
    id: '4-transfer',
    section: 4,
    title: 'SSH & file transfer',
    summary: 'Remote access, FTP and TFTP.',
    keyPoints: [
      'FTP uses TCP 20/21 and supports login and directory listing. TFTP uses UDP 69, with no login and no listing.',
      'Devices often copy IOS images and configs with TFTP or (S)FTP: "copy tftp: flash:".',
      'SSH needs a hostname, a domain name, RSA keys, local users or AAA, and "transport input ssh" on the VTY lines.',
      'SCP and SFTP copy files securely over SSH.',
    ],
    labs: ['ssh'],

    deck: 'ports',
  },
  // ---------- 5. Security Fundamentals ----------
  {
    id: '5-threats',
    section: 5,
    title: 'Threats & security programs',
    summary: 'Vulnerabilities, exploits and defenses.',
    keyPoints: [
      'Vulnerability = a weakness. Exploit = a way to use it. Threat = something that could exploit it. Mitigation reduces the risk.',
      'Common attacks: DoS/DDoS, spoofing, man-in-the-middle, reconnaissance, malware and social engineering (phishing).',
      'A security program combines user awareness, training and physical access control.',
      'Defense in depth: layers such as firewalls, IPS, ACLs, endpoint protection and training.',
    ],

    deck: 'security',
  },
  {
    id: '5-access',
    section: 5,
    title: 'Device access & passwords',
    summary: 'Locking down device logins.',
    keyPoints: [
      '"enable secret" stores a strong hash; "enable password" doesn’t (only weakly hidden by service password-encryption).',
      'Use local usernames with "login local", or AAA, instead of a shared line password.',
      'Good password policy: length, complexity, no reuse. Multi-factor authentication adds something you have or are.',
      'Certificates prove identity using a trusted CA; biometrics use something you are.',
    ],
    labs: ['first-setup', 'ssh'],

    deck: 'security',
  },
  {
    id: '5-aaa-vpn',
    section: 5,
    title: 'AAA & VPNs',
    summary: 'Central authentication and encrypted tunnels.',
    keyPoints: [
      'AAA = Authentication (who?), Authorization (what can you do?), Accounting (what did you do?).',
      'TACACS+ (TCP 49) encrypts the whole payload and separates the three As. RADIUS (UDP) encrypts only the password and combines authentication with authorization.',
      'Site-to-site IPsec VPNs connect whole networks; the VPN gateways do the encryption, invisible to hosts.',
      'Remote-access VPNs (often TLS-based, using a client) connect a single user to the company network.',
    ],

    deck: 'security',
  },
  {
    id: '5-acls',
    section: 5,
    title: 'ACLs',
    summary: 'Filtering with access control lists.',
    keyPoints: [
      'Standard ACLs (1–99, 1300–1999) match only the source IP, so place them near the destination.',
      'Extended ACLs (100–199, 2000–2699) match protocol, source, destination and ports, so place them near the source.',
      'Lines are checked top-down; the first match wins. An invisible "deny any" ends every ACL.',
      'One ACL per interface, per direction, per protocol. Apply with "ip access-group <acl> in|out".',
    ],
    labs: ['acl-standard', 'acl-extended'],

    deck: 'security',
  },
  {
    id: '5-l2sec',
    section: 5,
    title: 'Layer 2 security',
    summary: 'Port security, DHCP snooping and DAI.',
    keyPoints: [
      'Port security limits MAC addresses per access port. Violation modes are protect, restrict and shutdown (the default, which err-disables the port).',
      'DHCP snooping trusts only ports toward real DHCP servers and builds a binding table (MAC, IP, port, VLAN).',
      'Dynamic ARP Inspection checks ARP messages against the snooping table to stop ARP spoofing.',
      'Shut down unused ports and put them in an unused VLAN.',
    ],
    labs: ['port-security'],

    deck: 'security',
  },
  {
    id: '5-wsec',
    section: 5,
    title: 'Wireless security',
    summary: 'WPA2, WPA3 and authentication.',
    keyPoints: [
      'WEP is broken. WPA2 uses AES-CCMP. WPA3 adds SAE for personal mode and stronger enterprise options.',
      'Personal mode uses a pre-shared key (PSK); Enterprise mode uses 802.1X with a RADIUS server.',
      '802.1X roles: supplicant (client), authenticator (AP/WLC) and authentication server (RADIUS).',
      'On a WLC GUI, a WPA2-PSK WLAN is set under WLANs → Security → Layer 2.',
    ],

    deck: 'wireless',
  },
  // ---------- 6. Automation and Programmability ----------
  {
    id: '6-automation',
    section: 6,
    title: 'Automation & AI',
    summary: 'Why automate, and where AI fits.',
    keyPoints: [
      'Automation makes changes faster and consistent and reduces human error compared with box-by-box CLI.',
      'Predictive AI/ML spots patterns and anomalies (for example forecasting link congestion). Generative AI creates new content such as draft configs or summaries.',
      'AI-assisted operations still need human review. Generated configs can be wrong.',
      'Intent-based networking: you state the desired outcome and the controller works out the device configs.',
    ],

    deck: 'automation',
  },
  {
    id: '6-sdn',
    section: 6,
    title: 'Controller-based networking',
    summary: 'SDN, planes and fabrics.',
    keyPoints: [
      'Data plane forwards traffic; control plane decides how (routing protocols, STP); management plane is how admins access the device.',
      'An SDN controller centralizes the control plane. Northbound APIs (often REST) face apps; southbound APIs (NETCONF, OpenFlow and others) face devices.',
      'Underlay = the physical network and its routing. Overlay = virtual tunnels built on top (for example VXLAN). Fabric = both together.',
      'Cisco’s campus controller (Catalyst Center, formerly DNA Center) manages SD-Access fabrics.',
    ],

    deck: 'automation',
  },
  {
    id: '6-rest',
    section: 6,
    title: 'REST APIs',
    summary: 'HTTP verbs, CRUD and status codes.',
    keyPoints: [
      'CRUD → HTTP: Create = POST, Read = GET, Update = PUT/PATCH, Delete = DELETE.',
      'REST is stateless: each request carries everything needed, often including an auth token in a header.',
      'Status codes: 2xx success, 4xx client error (401 unauthorized, 403 forbidden, 404 not found), 5xx server error.',
      'Responses are usually JSON; the Content-Type header says which format.',
    ],

    deck: 'automation',
  },
  {
    id: '6-config',
    section: 6,
    title: 'Configuration management',
    summary: 'Ansible, Terraform, Puppet and Chef.',
    keyPoints: [
      'Ansible: agentless, push model over SSH, playbooks in YAML.',
      'Puppet: agent-based pull model, manifests in a Ruby-like DSL. Chef: agent-based, recipes and cookbooks in Ruby.',
      'Terraform: infrastructure as code, declarative HCL, popular for provisioning cloud resources.',
      'Benefits: consistent configs, version control and easy rollback, and less configuration drift.',
    ],

    deck: 'automation',
  },
  {
    id: '6-json',
    section: 6,
    title: 'JSON & data formats',
    summary: 'Reading JSON, YAML and XML.',
    keyPoints: [
      'JSON objects use { } with "key": value pairs; arrays use [ ].',
      'JSON values: string (double quotes), number, true/false, null, object or array.',
      'YAML relies on indentation; XML uses opening and closing tags.',
      'A JSON key must be a double-quoted string, and items are separated by commas (no trailing comma).',
    ],

    deck: 'automation',
  },
];

export const topicsForSection = (s: Topic) => TOPICS_MAP.filter((t) => t.section === s);
export const topicById = (id: string) => TOPICS_MAP.find((t) => t.id === id);
