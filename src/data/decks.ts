import { FlashDeck } from '../lib/types';

export const DECKS: { id: FlashDeck; title: string }[] = [
  { id: 'subnetting', title: 'Subnetting' },
  { id: 'ipv6', title: 'IPv6' },
  { id: 'ports', title: 'Ports & protocols' },
  { id: 'osi', title: 'OSI & TCP/IP' },
  { id: 'switching', title: 'Switching, VLANs & STP' },
  { id: 'routing', title: 'Routing & OSPF' },
  { id: 'ad', title: 'Administrative distance' },
  { id: 'services', title: 'IP services' },
  { id: 'security', title: 'Security' },
  { id: 'wireless', title: 'Wireless' },
  { id: 'automation', title: 'Automation & APIs' },
  { id: 'commands', title: 'Show commands' },
  { id: 'config', title: 'Config commands' },
  { id: 'acronyms', title: 'Acronyms' },
  { id: 'terms', title: 'Key terms' },
];

/** How the Cards tab lists them. */
export const DECK_GROUPS: { title: string; decks: FlashDeck[] }[] = [
  { title: 'Addressing and basics', decks: ['subnetting', 'ipv6', 'osi', 'ports'] },
  { title: 'Switching, routing and wireless', decks: ['switching', 'routing', 'ad', 'wireless'] },
  { title: 'Services, security and automation', decks: ['services', 'security', 'automation'] },
  { title: 'Commands and words', decks: ['commands', 'config', 'acronyms', 'terms'] },
];
