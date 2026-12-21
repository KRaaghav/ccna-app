import { FlashDeck } from '../lib/types';

export const DECKS: { id: FlashDeck; title: string; icon: string }[] = [
  { id: 'ports', title: 'Ports & protocols', icon: '🔢' },
  { id: 'osi', title: 'OSI & TCP/IP', icon: '🧱' },
  { id: 'commands', title: 'Show commands', icon: '💻' },
  { id: 'acronyms', title: 'Acronyms', icon: '🔤' },
  { id: 'ad', title: 'Administrative distance', icon: '🛣️' },
  { id: 'terms', title: 'Key terms', icon: '📘' },
];
