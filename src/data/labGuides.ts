// The "Show the commands" list for every guided lab: one entry per task, in the same order as
// the lab's tasks. Commands start from global configuration mode; the screen
// adds "enable" and "configure terminal" when you're not there yet, or "end" before saving.

export interface GuideStep {
  /** What this step does and why, in plain words. */
  why: string;
  on: { device: string; commands: string[] }[];
}

const step = (device: string, why: string, ...commands: string[]): GuideStep => ({ why, on: [{ device, commands }] });

const HTTP_LINE = 'deny tcp 192.168.1.0 0.0.0.255 host 192.168.2.10 eq 80';
const ALLOW_REST = ['ip access-list extended NO-HTTP', 'permit ip any any'];
const PAT = 'ip nat inside source list 1 interface g0/1 overload';

export const LAB_GUIDES: Record<string, GuideStep[]> = {
  'first-setup': [
    step('SW1', 'Every new switch is called “Switch”. A clear name tells you which one you’re working on.', 'hostname SW1'),
    step('SW1', 'This password protects full access. “Secret” stores it scrambled, so use it instead of “enable password”.', 'enable secret Lab-pass1'),
    step('SW1', 'The console is the port you plug a cable into. Give it a password, then “login” makes it ask for one.', 'line console 0', 'password Lab-pass2', 'login'),
    step('SW1', 'The console password is stored as plain text. This hides it from anyone looking over your shoulder. It’s weak, but better than nothing.', 'service password-encryption'),
    step('SW1', 'A banner shows before anyone signs in. The # marks where your message starts and ends.', 'banner motd #Staff only#'),
    step('SW1', 'A switch’s own address sits on a VLAN, not on a port. You need it to manage the switch over the network.', 'interface vlan 1', 'ip address 192.168.1.2 255.255.255.0', 'no shutdown'),
    step('SW1', 'The gateway lets the switch answer you when you’re in a different network.', 'ip default-gateway 192.168.1.1'),
    step('SW1', 'Changes only live in memory until you save them. Saving is done outside configuration mode, so “end” comes first.', 'copy running-config startup-config'),
  ],
  'vlans-trunk': [
    step('SW1', 'A VLAN splits one switch into separate networks. Give Sales its own, number 10.', 'vlan 10', 'name SALES'),
    step('SW1', 'Do the same for Engineering, with number 20.', 'vlan 20', 'name ENG'),
    step('SW1', 'The native VLAN carries traffic that has no VLAN tag. Using an empty one, 99, is safer than the default.', 'vlan 99', 'name NATIVE'),
    step('SW1', 'An access port belongs to one VLAN and connects one device. Put the two Sales ports in VLAN 10.', 'interface range f0/1 - 2', 'switchport mode access', 'switchport access vlan 10'),
    step('SW1', 'Put the two Engineering ports in VLAN 20.', 'interface range f0/3 - 4', 'switchport mode access', 'switchport access vlan 20'),
    step('SW1', 'A trunk is one cable that carries many VLANs. Use it for the link to the core switch.', 'interface g0/1', 'switchport mode trunk', 'switchport trunk native vlan 99'),
    step('SW1', 'By default a trunk carries every VLAN. List only the ones you need.', 'interface g0/1', 'switchport trunk allowed vlan 10,20,99'),
  ],
  'router-on-a-stick': [
    step('R1', 'Router ports start switched off. Turn on the one that faces the switch.', 'interface g0/0', 'no shutdown'),
    step('R1', 'A subinterface is a virtual port. This one handles VLAN 10 and becomes its gateway. Set the VLAN before the address.', 'interface g0/0.10', 'encapsulation dot1Q 10', 'ip address 192.168.10.1 255.255.255.0'),
    step('R1', 'Add a second subinterface for VLAN 20. Now R1 can pass traffic between the two.', 'interface g0/0.20', 'encapsulation dot1Q 20', 'ip address 192.168.20.1 255.255.255.0'),
  ],
  'static-routes': [
    step('R1', 'Give the port that faces your LAN an address, then turn it on.', 'interface g0/1', 'ip address 192.168.1.1 255.255.255.0', 'no shutdown'),
    step('R1', 'Set up the main link to R2. A /30 has just two usable addresses, which is perfect for a link between two routers.', 'interface g0/0', 'ip address 10.0.12.1 255.255.255.252', 'no shutdown'),
    step('R1', 'Set up the backup link to R3 the same way.', 'interface g0/2', 'ip address 10.0.13.1 255.255.255.252', 'no shutdown'),
    step('R1', 'Tell R1 how to reach the far network: send that traffic to R2.', 'ip route 192.168.2.0 255.255.255.0 10.0.12.2'),
    step('R1', 'Add a backup through R3. The 5 at the end makes it less preferred, so it is only used if the first route goes away.', 'ip route 192.168.2.0 255.255.255.0 10.0.13.2 5'),
  ],
  ospf: [
    step('R1', 'OSPF needs working ports first. Address both of R1’s ports and turn them on.', 'interface g0/0', 'ip address 10.0.12.1 255.255.255.252', 'no shutdown', 'interface g0/1', 'ip address 192.168.1.1 255.255.255.0', 'no shutdown'),
    step('R2', 'Do the same on R2, with its own addresses.', 'interface g0/0', 'ip address 10.0.12.2 255.255.255.252', 'no shutdown', 'interface g0/1', 'ip address 192.168.2.1 255.255.255.0', 'no shutdown'),
    step('R1', 'Start OSPF, and give R1 a name that is easy to recognize. A router ID looks like an IP address.', 'router ospf 1', 'router-id 1.1.1.1'),
    step('R2', 'Start OSPF on R2 with its own router ID.', 'router ospf 1', 'router-id 2.2.2.2'),
    step('R1', 'Tell OSPF which networks to share. The third number is a wildcard mask: the subnet mask turned inside out.', 'router ospf 1', 'network 10.0.12.0 0.0.0.3 area 0', 'network 192.168.1.0 0.0.0.255 area 0'),
    step('R2', 'Share R2’s networks too. Both routers must use the same area.', 'router ospf 1', 'network 10.0.12.0 0.0.0.3 area 0', 'network 192.168.2.0 0.0.0.255 area 0'),
    {
      why: 'There are only PCs on the LAN side, so sending them OSPF messages is wasteful and unsafe. Passive keeps the network shared but stays quiet.',
      on: [
        { device: 'R1', commands: ['router ospf 1', 'passive-interface g0/1'] },
        { device: 'R2', commands: ['router ospf 1', 'passive-interface g0/1'] },
      ],
    },
  ],
  'acl-standard': [
    step('R1', 'An access list is a set of allow and block rules. Write the block rule, then apply it where traffic leaves toward the servers.', 'access-list 10 deny host 192.168.1.50', 'interface g0/1', 'ip access-group 10 out'),
    step('R1', 'Block just the intern’s PC.', 'access-list 10 deny host 192.168.1.50'),
    step('R1', 'Every list ends with a hidden “block everything else”. Allow the rest, or nobody gets through.', 'access-list 10 permit any'),
  ],
  'acl-extended': [
    step('R1', 'An extended list can match the kind of traffic, not just who sent it. Create it, then apply it where users’ traffic comes in.', 'ip access-list extended NO-HTTP', HTTP_LINE, 'exit', 'interface g0/0', 'ip access-group NO-HTTP in'),
    step('R1', 'Block web traffic (TCP port 80) from users to that one server.', 'ip access-list extended NO-HTTP', HTTP_LINE),
    step('R1', 'Allow everything else, because the list ends with a hidden “block everything”.', ...ALLOW_REST),
    step('R1', 'Allow everything else, and ping works again.', ...ALLOW_REST),
    step('R1', 'Allow everything else, and other web servers work again.', ...ALLOW_REST),
  ],
  'nat-pat': [
    step('R1', 'NAT swaps private addresses for a public one. First, mark the side with your private network as inside.', 'interface g0/0', 'ip nat inside'),
    step('R1', 'Mark the internet side as outside.', 'interface g0/1', 'ip nat outside'),
    step('R1', 'List who may be translated (the whole LAN), then use that list in the NAT rule.', 'access-list 1 permit 192.168.1.0 0.0.0.255', PAT),
    step('R1', 'Overload lets many devices share one public address. The router tells them apart by port number.', PAT),
    step('R1', 'Send all traffic for the internet to the provider’s router.', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1'),
  ],
  dhcp: [
    step('R1', 'DHCP hands out addresses automatically. First, keep back the ones already used by routers and printers.', 'ip dhcp excluded-address 192.168.1.1 192.168.1.10'),
    step('R1', 'Create a pool and say which network it gives addresses from.', 'ip dhcp pool LAN', 'network 192.168.1.0 255.255.255.0'),
    step('R1', 'Tell clients which router leads out of their network.', 'ip dhcp pool LAN', 'default-router 192.168.1.1'),
    step('R1', 'Tell clients which server looks up website names.', 'ip dhcp pool LAN', 'dns-server 8.8.8.8'),
  ],
  'port-security': [
    step('SW1', 'Port security only works on access ports, so set that first. You can do four ports at once.', 'interface range f0/1 - 4', 'switchport mode access', 'switchport access vlan 10'),
    step('SW1', 'Turn port security on. It limits which devices can use a port.', 'interface range f0/1 - 4', 'switchport port-security'),
    step('SW1', 'Allow two devices per port, for example a phone and a PC.', 'interface range f0/1 - 4', 'switchport port-security maximum 2'),
    step('SW1', 'Sticky means the switch remembers the first devices it sees, so you don’t type their addresses.', 'interface range f0/1 - 4', 'switchport port-security mac-address sticky'),
    step('SW1', 'Restrict blocks unknown devices and records it, but keeps the port on for everyone else.', 'interface range f0/1 - 4', 'switchport port-security violation restrict'),
    step('SW1', 'Turn off unused ports, so nobody can plug in and get access.', 'interface f0/24', 'shutdown'),
  ],
  ssh: [
    step('R1', 'Name the router. Its security keys are built from its name.', 'hostname R1'),
    step('R1', 'Set a domain name. The keys need this too.', 'ip domain-name lab.local'),
    step('R1', 'Create the keys that encrypt your connection.', 'crypto key generate rsa modulus 2048'),
    step('R1', 'Use version 2 of SSH. Version 1 isn’t safe.', 'ip ssh version 2'),
    step('R1', 'Create an account to sign in with.', 'username admin secret Lab-pass1'),
    step('R1', 'Protect full access with its own password.', 'enable secret Lab-pass2'),
    step('R1', 'VTY lines are how people connect from far away. Make them ask for the account you created.', 'line vty 0 4', 'login local'),
    step('R1', 'Accept SSH only. Telnet sends passwords as plain text.', 'line vty 0 4', 'transport input ssh'),
  ],
  etherchannel: [
    step('SW1', 'EtherChannel joins two cables into one faster link. Active means SW1 starts the conversation.', 'interface range g0/1 - 2', 'channel-group 1 mode active'),
    step('SW2', 'Do the same on SW2. Passive means it answers when SW1 asks.', 'interface range g0/1 - 2', 'channel-group 1 mode passive'),
    step('SW1', 'If both sides wait, the link never forms. Make at least one side active.', 'interface range g0/1 - 2', 'channel-group 1 mode active'),
    {
      why: 'The joined link has its own port, Port-channel 1. Make it a trunk on both switches.',
      on: [
        { device: 'SW1', commands: ['interface port-channel 1', 'switchport mode trunk'] },
        { device: 'SW2', commands: ['interface port-channel 1', 'switchport mode trunk'] },
      ],
    },
  ],
  'spanning-tree': [
    {
      why: 'Spanning tree stops traffic going round in circles when there are two paths. The rapid version recovers in seconds, not up to 50. Set it on both switches.',
      on: [
        { device: 'SW1', commands: ['spanning-tree mode rapid-pvst'] },
        { device: 'SW2', commands: ['spanning-tree mode rapid-pvst'] },
      ],
    },
    step('SW1', 'All paths are worked out from the root bridge, so it should be your main switch. The lowest priority wins, and this lowers SW1’s.', 'spanning-tree vlan 10,20 root primary'),
    step('SW2', 'A PC can’t cause a loop, so its port doesn’t need to wait. PortFast lets it work right away. Never use it between switches.', 'interface range f0/1 - 2', 'spanning-tree portfast'),
    step('SW2', 'BPDU guard shuts a port down if someone plugs a switch into it. It belongs on every PortFast port.', 'interface range f0/1 - 2', 'spanning-tree bpduguard enable'),
  ],
  ipv6: [
    step('R1', 'A router doesn’t pass IPv6 traffic along until you turn this on.', 'ipv6 unicast-routing'),
    step('R1', 'Give the office side its address. IPv6 uses /64 instead of a subnet mask.', 'interface g0/1', 'ipv6 address 2001:db8:1:1::1/64', 'no shutdown'),
    step('R1', 'Do the same for the link to R2.', 'interface g0/0', 'ipv6 address 2001:db8:1:12::1/64', 'no shutdown'),
    step('R1', 'Tell R1 that the branch network is behind R2.', 'ipv6 route 2001:db8:1:2::/64 2001:db8:1:12::2'),
  ],
  'ntp-syslog': [
    step('R1', 'NTP keeps the clock right. Without it, times in the logs don’t match between devices.', 'ntp server 192.168.1.20'),
    step('R1', 'Syslog sends a copy of every message to one server, so the logs survive if R1 fails.', 'logging host 192.168.1.30'),
    step('R1', 'Messages have levels from 0, the most serious, to 7. Warnings is 4, so this sends 0 to 4.', 'logging trap warnings'),
    step('R1', 'Save, so the settings are still there after a restart.', 'copy running-config startup-config'),
  ],
};
