// Gentle term/meaning pairs for Lantern Sky, the calm CCNA game in Zen.
// Kept deliberately easy and short: this is for winding down, not drilling.
// Each "whisper" is a soft one-line fact shown when the pair becomes a star.
// All original wording.

export interface ZenPair {
  term: string;
  meaning: string;
  whisper: string;
}

export const ZEN_PAIRS: ZenPair[] = [
  { term: 'Router', meaning: 'Connects different networks', whisper: 'Routers read IP addresses and pick the best path onward.' },
  { term: 'Switch', meaning: 'Connects devices in one LAN', whisper: 'Switches learn MAC addresses so frames go only where they need to.' },
  { term: 'VLAN', meaning: 'A separate group on one switch', whisper: 'VLANs let one switch act like several smaller ones.' },
  { term: 'Trunk', meaning: 'A link that carries many VLANs', whisper: 'Trunks tag each frame so the other side knows its VLAN.' },
  { term: 'MAC address', meaning: 'A device’s hardware ID', whisper: 'MAC addresses are 48 bits, written in hex.' },
  { term: 'IP address', meaning: 'A device’s network address', whisper: 'IPv4 addresses are 32 bits, split into four octets.' },
  { term: 'DHCP', meaning: 'Hands out IP addresses', whisper: 'DHCP follows four steps: Discover, Offer, Request, Acknowledge.' },
  { term: 'DNS', meaning: 'Turns names into IP addresses', whisper: 'DNS is like a phone book for the internet.' },
  { term: 'Gateway', meaning: 'The way out of your subnet', whisper: 'Traffic for other networks goes to the default gateway.' },
  { term: 'Subnet mask', meaning: 'Marks the network part', whisper: 'A /24 mask is 255.255.255.0.' },
  { term: 'Ping', meaning: 'Checks if a host can be reached', whisper: 'Ping uses ICMP echo request and echo reply.' },
  { term: 'OSPF', meaning: 'A link-state routing protocol', whisper: 'OSPF routers share a map of the network and each find the shortest path.' },
  { term: 'STP', meaning: 'Stops switching loops', whisper: 'Spanning Tree quietly blocks extra paths so frames don’t loop forever.' },
  { term: 'NAT', meaning: 'Swaps private and public addresses', whisper: 'NAT lets many devices at home share one public address.' },
  { term: 'ACL', meaning: 'A list that permits or denies', whisper: 'Every ACL ends with a hidden “deny any”.' },
  { term: 'SSH', meaning: 'Secure remote login', whisper: 'SSH uses TCP port 22 and encrypts everything.' },
  { term: 'Telnet', meaning: 'Remote login without encryption', whisper: 'Telnet uses port 23 and sends passwords in plain text.' },
  { term: 'TCP', meaning: 'Reliable, ordered delivery', whisper: 'TCP starts with a three-way handshake: SYN, SYN-ACK, ACK.' },
  { term: 'UDP', meaning: 'Fast, no delivery checks', whisper: 'UDP is great for voice and video, where speed matters most.' },
  { term: 'Loopback', meaning: 'A virtual interface that stays up', whisper: '127.0.0.1 always points back to your own device.' },
  { term: 'Access point', meaning: 'Connects wireless clients', whisper: 'Access points bridge Wi-Fi clients onto the wired network.' },
  { term: 'SSID', meaning: 'A Wi-Fi network’s name', whisper: 'The SSID is the name you see when you pick a Wi-Fi network.' },
  { term: 'Firewall', meaning: 'Filters traffic by rules', whisper: 'Firewalls keep track of conversations and allow the replies back in.' },
  { term: 'NTP', meaning: 'Keeps clocks in sync', whisper: 'Matching clocks make logs much easier to read.' },
  { term: 'Syslog', meaning: 'Collects device messages', whisper: 'Syslog levels run from 0 (emergency) to 7 (debug).' },
  { term: 'IPv6', meaning: 'The 128-bit address family', whisper: 'IPv6 addresses are written in eight groups of hex.' },
  { term: 'Broadcast', meaning: 'A message to everyone in the LAN', whisper: 'Routers don’t forward broadcasts, which keeps them local.' },
  { term: 'Port number', meaning: 'Picks the app on a host', whisper: 'HTTPS listens on port 443.' },
  { term: 'Cable', meaning: 'Copper or fiber that carries signals', whisper: 'Fiber carries light, so it can run much farther than copper.' },
  { term: 'Hub', meaning: 'Repeats signals to every port', whisper: 'Hubs are old-school; switches replaced them.' },
  { term: 'Static route', meaning: 'A path you type in by hand', whisper: 'Static routes never change unless you change them.' },
  { term: 'Default route', meaning: 'The route for everything else', whisper: 'The default route is 0.0.0.0/0, the catch-all.' },
  { term: 'ARP', meaning: 'Finds a MAC from an IP', whisper: 'ARP asks the LAN, “who has this IP?”, and the owner replies.' },
  { term: 'EtherChannel', meaning: 'Bundles links into one', whisper: 'EtherChannel joins several links for more bandwidth and backup.' },
  { term: 'Port security', meaning: 'Limits MACs on a switch port', whisper: 'Port security can shut a port if an unknown device plugs in.' },
  { term: 'Controller', meaning: 'Manages the network centrally', whisper: 'In SDN, a controller gives the network one central brain.' },
  { term: 'JSON', meaning: 'A simple data format', whisper: 'JSON uses curly braces and key-value pairs.' },
  { term: 'API', meaning: 'Lets programs talk to each other', whisper: 'REST APIs use simple verbs like GET and POST.' },
  { term: 'QoS', meaning: 'Gives important traffic priority', whisper: 'QoS lets voice calls stay clear when the link is busy.' },
  { term: 'Password', meaning: 'Something you know', whisper: 'Adding a second factor makes logins much safer.' },
];
