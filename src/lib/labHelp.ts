// Plain-language help for the command line: where you are, what a command
// does, and what to try when one doesn't work.

import type { IosSession, Mode } from './ios/cli';

const PLACE: Record<Mode, { title: string; tip: string }> = {
  user: { title: 'Looking only', tip: 'Type enable to get full access.' },
  priv: { title: 'Full access', tip: 'Type show commands to look, or configure terminal to make changes.' },
  config: { title: 'Changing the whole device', tip: 'Type end when you’re finished.' },
  if: { title: 'Changing a port', tip: 'Type exit to go back a level.' },
  vlan: { title: 'Changing a VLAN', tip: 'Type exit to go back a level.' },
  router: { title: 'Changing OSPF', tip: 'Type exit to go back a level.' },
  line: { title: 'Changing sign-in lines', tip: 'Type exit to go back a level.' },
  dhcp: { title: 'Changing a DHCP pool', tip: 'Type exit to go back a level.' },
  nacl: { title: 'Changing an access list', tip: 'Type exit to go back a level.' },
};

export const whereAmI = (mode: Mode) => PLACE[mode];

/**
 * What you have to type first to reach the place where a step's commands work.
 * That's global configuration, except for saving, which is done outside it.
 */
export function wayIn(mode: Mode, commands: string[] = []): string[] {
  if (commands[0]?.startsWith('copy ')) return mode === 'user' ? ['enable'] : mode === 'priv' ? [] : ['end'];
  return mode === 'user' ? ['enable', 'configure terminal'] : mode === 'priv' ? ['configure terminal'] : [];
}

/**
 * Which of a step's commands have been run. A command that appears twice (like
 * "no shutdown" on two ports) needs running twice before both are ticked.
 */
export function tickOff(commands: string[], typed: string[]): boolean[] {
  const left = [...typed];
  return commands.map((c) => {
    const at = left.indexOf(c.toLowerCase());
    if (at < 0) return false;
    left.splice(at, 1);
    return true;
  });
}

const OPEN: Partial<Record<Mode, string>> = {
  if: 'Pick a port first, for example: interface g0/1',
  vlan: 'Open a VLAN first, for example: vlan 10',
  router: 'Open OSPF first: router ospf 1',
  line: 'Open the lines first: line vty 0 4',
  dhcp: 'Open a pool first, for example: ip dhcp pool LAN',
  nacl: 'Open an access list first, for example: ip access-list extended NAME',
};

/** A friendly next step after a command that didn't work, or null if it was fine. */
export function explainError(session: IosSession, typed: string, output: string[], before: Mode): string | null {
  if (output.some((l) => l.startsWith('% Incomplete'))) return 'That’s only the start of a command. Type it again with ? at the end to see what comes next.';
  if (output.some((l) => l.startsWith('% Ambiguous'))) return 'That could mean more than one command. Type a few more letters.';
  if (!output.some((l) => l.startsWith('% Invalid'))) return null;
  const works = session.worksIn(typed);
  const configuring = before !== 'user' && before !== 'priv';
  if (works.includes('priv')) return configuring ? `You’re changing settings right now. Put do in front: do ${typed.trim()}` : 'You need full access for that. Type enable first.';
  if (works.includes('config')) return before === 'user' ? 'That changes settings. Type enable, then configure terminal, then try again.' : 'That changes settings. Type configure terminal first.';
  const place = works.find((m) => OPEN[m]);
  if (place) return configuring ? OPEN[place]! : `${before === 'user' ? 'Type enable, then configure terminal. ' : 'Type configure terminal. '}${OPEN[place]}`;
  return 'That isn’t a command here. Check the spelling, or type ? to see your choices.';
}

const MEANING: [RegExp, string][] = [
  [/^enable$/, 'Get full access'],
  [/^configure terminal$/, 'Start making changes'],
  [/^exit$/, 'Go back a level'],
  [/^end$/, 'Stop making changes'],
  [/^copy running-config startup-config$/, 'Save your settings'],
  [/^interface vlan /, 'The switch’s own address goes here'],
  [/^line console /, 'Open the cable sign-in line'],
  [/^password /, 'Set its password'],
  [/^login$/, 'Ask for that password'],
  [/^service password-encryption$/, 'Hide passwords in the settings'],
  [/^banner motd /, 'Message before signing in'],
  [/^ip default-gateway /, 'The way out for the switch'],
  [/^spanning-tree mode /, 'Use the faster version'],
  [/^spanning-tree vlan .* root primary$/, 'Make this switch the root'],
  [/^spanning-tree portfast$/, 'Start working right away'],
  [/^spanning-tree bpduguard /, 'Shut down if a switch appears'],
  [/^ipv6 unicast-routing$/, 'Start passing IPv6 along'],
  [/^ipv6 address /, 'Set the IPv6 address'],
  [/^ipv6 route /, 'How to reach this network'],
  [/^ntp server /, 'Where to get the time'],
  [/^logging host /, 'Where to send logs'],
  [/^logging trap /, 'How serious before sending'],
  [/^show spanning-tree$/, 'Priority and ports for each VLAN'],
  [/^vlan \d+$/, 'Create this VLAN and open it'],
  [/^name /, 'Name it'],
  [/^interface range /, 'Pick several ports at once'],
  [/^interface port-channel /, 'Open the joined link'],
  [/^interface \S+\.\d+$/, 'Create a virtual port'],
  [/^interface /, 'Pick this port'],
  [/^switchport mode access$/, 'One device, one VLAN'],
  [/^switchport access vlan /, 'Put the port in this VLAN'],
  [/^switchport mode trunk$/, 'Carry many VLANs'],
  [/^switchport trunk native vlan /, 'VLAN for untagged traffic'],
  [/^switchport trunk allowed vlan /, 'Carry only these VLANs'],
  [/^switchport port-security maximum /, 'How many devices to allow'],
  [/^switchport port-security mac-address sticky$/, 'Remember devices automatically'],
  [/^switchport port-security violation /, 'What to do with unknown devices'],
  [/^switchport port-security$/, 'Turn port security on'],
  [/^channel-group /, 'Join these ports together'],
  [/^encapsulation dot1Q /, 'Handle this VLAN’s traffic'],
  [/^ip address /, 'Set the address and mask'],
  [/^no shutdown$/, 'Turn the port on'],
  [/^shutdown$/, 'Turn the port off'],
  [/^ip route 0\.0\.0\.0 /, 'Where to send everything else'],
  [/^ip route /, 'How to reach this network'],
  [/^router ospf /, 'Start OSPF, or go back into it'],
  [/^router-id /, 'Give this router an ID'],
  [/^network .* area /, 'Share this network'],
  [/^network /, 'Give out addresses from here'],
  [/^passive-interface /, 'Send no OSPF messages here'],
  [/^access-list \S+ deny|^deny /, 'Block this traffic'],
  [/^access-list \S+ permit|^permit /, 'Allow this traffic'],
  [/^ip access-list /, 'Create this list, or open it'],
  [/^ip access-group /, 'Use the list on this port'],
  [/^ip nat inside source /, 'Translate everyone on the list'],
  [/^ip nat (inside|outside)$/, 'Which side this port is on'],
  [/^ip dhcp excluded-address /, 'Never give these out'],
  [/^ip dhcp pool /, 'Create this pool, or open it'],
  [/^default-router /, 'The way out for clients'],
  [/^dns-server /, 'Who looks up names'],
  [/^hostname /, 'Name the device'],
  [/^ip domain-name /, 'Set the domain'],
  [/^crypto key generate /, 'Create the keys'],
  [/^ip ssh version /, 'Use the safe version'],
  [/^username /, 'Create an account'],
  [/^enable secret /, 'Password for full access'],
  [/^line vty /, 'Open the remote sign-in lines'],
  [/^login local$/, 'Ask for a username'],
  [/^transport input /, 'Which connections to accept'],
  [/^show vlan brief$/, 'Which port is in which VLAN'],
  [/^show interfaces trunk$/, 'Trunks, native and allowed VLANs'],
  [/^show interfaces status$/, 'Which ports are up'],
  [/^show etherchannel summary$/, 'Joined links and their state'],
  [/^show ip interface brief$/, 'Every port, its address and state'],
  [/^show ip route$/, 'Where traffic gets sent'],
  [/^show ip protocols$/, 'OSPF settings'],
  [/^show access-lists$/, 'Allow and block rules'],
  [/^show running-config$/, 'Every setting on the device'],
];

export const meaning = (command: string): string | undefined => MEANING.find(([re]) => re.test(command))?.[1];

/** Good places to look first when you don't know what's wrong. */
export const LOOK: Record<'router' | 'switch', string[]> = {
  router: ['show ip interface brief', 'show ip route', 'show ip protocols', 'show access-lists', 'show running-config'],
  switch: ['show vlan brief', 'show interfaces trunk', 'show interfaces status', 'show etherchannel summary', 'show spanning-tree', 'show running-config'],
};
