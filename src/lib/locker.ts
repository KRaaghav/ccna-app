// Pip's locker: things Pip can wear, unlocked by studying. Nothing here can be bought.

export interface LockerStats {
  level: number;
  longestStreak: number;
  labs: number;
  subnets: number;
  cards: number;
  stops: number;
  passes: number;
  rushBest: number;
  bestExam: number;
  tickets: number;
  /** Finished breaks in the Quiet car. */
  quiet: number;
}

export type GearSlot = 'hat' | 'extra' | 'hand' | 'paint' | 'place';
export type GearId =
  | 'headset' | 'beanie' | 'hardhat' | 'conductor' | 'party' | 'wizard' | 'grad' | 'crown' | 'nightcap' | 'detective'
  | 'bowtie' | 'shades' | 'scarf' | 'goggles' | 'medal'
  | 'mug' | 'tester' | 'flag' | 'lantern' | 'trophy'
  | 'paint-red' | 'paint-green' | 'paint-orange' | 'paint-purple' | 'paint-teal' | 'paint-midnight' | 'paint-copper'
  | 'platform' | 'servers' | 'nighttrain' | 'desk' | 'summit';

export interface Gear {
  id: GearId;
  slot: GearSlot;
  title: string;
  how: string;
  stat: keyof LockerStats;
  need: number;
}

/** Everything Pip has on. Null means bare, or the standard blue, or the locker room. */
export type Outfit = Record<GearSlot, GearId | null>;
export const SLOTS: { slot: GearSlot; title: string; key: 'pipHat' | 'pipExtra' | 'pipHand' | 'pipPaint' | 'pipPlace' }[] = [
  { slot: 'hat', title: 'Hats', key: 'pipHat' },
  { slot: 'extra', title: 'Face', key: 'pipExtra' },
  { slot: 'hand', title: 'Held', key: 'pipHand' },
  { slot: 'paint', title: 'Paint', key: 'pipPaint' },
  { slot: 'place', title: 'Places', key: 'pipPlace' },
];
type Saved = Record<(typeof SLOTS)[number]['key'], GearId | null>;
export const outfitFrom = (s: Saved): Outfit => ({ hat: s.pipHat, extra: s.pipExtra, hand: s.pipHand, paint: s.pipPaint, place: s.pipPlace });
export const toSaved = (o: Outfit): Saved => ({ pipHat: o.hat, pipExtra: o.extra, pipHand: o.hand, pipPaint: o.paint, pipPlace: o.place });
export const BARE: Outfit = { hat: null, extra: null, hand: null, paint: null, place: null };

export const PAINT: Partial<Record<GearId, string>> = {
  'paint-red': '#D40A2E',
  'paint-green': '#00865A',
  'paint-orange': '#E37A00',
  'paint-purple': '#7A3E9D',
  'paint-teal': '#00808F',
  'paint-midnight': '#3A4A86',
  'paint-copper': '#A9572B',
};

export const GEAR: Gear[] = [
  { id: 'headset', slot: 'hat', title: 'Help desk headset', how: 'Finish a lab', stat: 'labs', need: 1 },
  { id: 'beanie', slot: 'hat', title: 'Server room beanie', how: 'Reach a 3-day streak', stat: 'longestStreak', need: 3 },
  { id: 'conductor', slot: 'hat', title: 'Conductor cap', how: 'Pass 5 stops', stat: 'stops', need: 5 },
  { id: 'hardhat', slot: 'hat', title: 'Cable crew hard hat', how: 'Finish 4 labs', stat: 'labs', need: 4 },
  { id: 'party', slot: 'hat', title: 'Party hat', how: 'Fill a weekly pass', stat: 'passes', need: 1 },
  { id: 'wizard', slot: 'hat', title: 'Subnet wizard hat', how: 'Solve 50 subnets', stat: 'subnets', need: 50 },
  { id: 'grad', slot: 'hat', title: 'Graduation cap', how: 'Score 82% on a mock exam', stat: 'bestExam', need: 82 },
  { id: 'crown', slot: 'hat', title: 'Crown', how: 'Reach a 30-day streak', stat: 'longestStreak', need: 30 },
  { id: 'nightcap', slot: 'hat', title: 'Nightcap', how: 'Finish 3 breaks in the Quiet car', stat: 'quiet', need: 3 },
  { id: 'detective', slot: 'hat', title: 'Detective hat', how: 'Fix 3 repair tickets', stat: 'tickets', need: 3 },
  { id: 'bowtie', slot: 'extra', title: 'Bow tie', how: 'Learn 25 flashcards', stat: 'cards', need: 25 },
  { id: 'shades', slot: 'extra', title: 'Shades', how: 'Reach level 5', stat: 'level', need: 5 },
  { id: 'scarf', slot: 'extra', title: 'Winter scarf', how: 'Reach a 7-day streak', stat: 'longestStreak', need: 7 },
  { id: 'goggles', slot: 'extra', title: 'Speed goggles', how: 'Score 400 in Port Rush', stat: 'rushBest', need: 400 },
  { id: 'medal', slot: 'extra', title: 'Repair medal', how: 'Fix all 10 repair tickets', stat: 'tickets', need: 10 },
  { id: 'mug', slot: 'hand', title: 'Warm mug', how: 'Finish a break in the Quiet car', stat: 'quiet', need: 1 },
  { id: 'tester', slot: 'hand', title: 'Cable tester', how: 'Fix a repair ticket', stat: 'tickets', need: 1 },
  { id: 'flag', slot: 'hand', title: 'Signal flag', how: 'Pass 10 stops', stat: 'stops', need: 10 },
  { id: 'lantern', slot: 'hand', title: 'Night lantern', how: 'Finish 10 breaks in the Quiet car', stat: 'quiet', need: 10 },
  { id: 'trophy', slot: 'hand', title: 'Exam trophy', how: 'Score 90% on a mock exam', stat: 'bestExam', need: 90 },
  { id: 'paint-red', slot: 'paint', title: 'Express red', how: 'Reach level 3', stat: 'level', need: 3 },
  { id: 'paint-green', slot: 'paint', title: 'Link-light green', how: 'Finish 2 labs', stat: 'labs', need: 2 },
  { id: 'paint-orange', slot: 'paint', title: 'Safety orange', how: 'Pass 3 stops', stat: 'stops', need: 3 },
  { id: 'paint-purple', slot: 'paint', title: 'Subnet purple', how: 'Solve 20 subnets', stat: 'subnets', need: 20 },
  { id: 'paint-teal', slot: 'paint', title: 'Fiber teal', how: 'Learn 10 flashcards', stat: 'cards', need: 10 },
  { id: 'paint-midnight', slot: 'paint', title: 'Midnight', how: 'Finish 5 breaks in the Quiet car', stat: 'quiet', need: 5 },
  { id: 'paint-copper', slot: 'paint', title: 'Copper', how: 'Reach a 14-day streak', stat: 'longestStreak', need: 14 },
  { id: 'platform', slot: 'place', title: 'Station platform', how: 'Pass your first stop', stat: 'stops', need: 1 },
  { id: 'nighttrain', slot: 'place', title: 'Night train', how: 'Finish 2 breaks in the Quiet car', stat: 'quiet', need: 2 },
  { id: 'servers', slot: 'place', title: 'Server room', how: 'Finish 3 labs', stat: 'labs', need: 3 },
  { id: 'desk', slot: 'place', title: 'Repair desk', how: 'Fix 5 repair tickets', stat: 'tickets', need: 5 },
  { id: 'summit', slot: 'place', title: 'The summit', how: 'Pass 18 stops, half the map', stat: 'stops', need: 18 },
];

export const unlocked = (g: Gear, s: LockerStats) => s[g.stat] >= g.need;
export const unlockedIds = (s: LockerStats): GearId[] => GEAR.filter((g) => unlocked(g, s)).map((g) => g.id);

/** The locked item you're closest to, or null when you have everything. */
export function nextUnlock(s: LockerStats): Gear | null {
  const share = (g: Gear) => s[g.stat] / g.need;
  return GEAR.filter((g) => !unlocked(g, s)).sort((a, b) => share(b) - share(a) || a.need - b.need)[0] ?? null;
}

/** A random outfit from what's unlocked. Never the one Pip already has on, if there's a choice. */
export function surprise(s: LockerStats, now: Outfit, rng: () => number = Math.random): Outfit {
  let next = now;
  for (let i = 0; i < 12 && JSON.stringify(next) === JSON.stringify(now); i++) {
    next = { ...BARE };
    for (const { slot } of SLOTS) {
      const have = GEAR.filter((g) => g.slot === slot && unlocked(g, s));
      if (have.length) next[slot] = have[Math.floor(rng() * have.length)].id;
    }
    // With one item per slot there's only one full outfit, so leave something off.
    if (JSON.stringify(next) === JSON.stringify(now)) next[SLOTS[Math.floor(rng() * SLOTS.length)].slot] = null;
  }
  return next;
}

/** What Pip says when you tap. */
export function pipLine(o: Outfit, n: number): string {
  const about: Partial<Record<GearId, string>> = {
    headset: 'Help desk, this is Pip. Have you checked the cable?',
    beanie: 'Server rooms are freezing. This helps.',
    hardhat: 'Safety first. Then subnetting.',
    conductor: 'All aboard. Next stop, OSPF.',
    wizard: 'A /27? Thirty addresses. No spell needed.',
    grad: 'I always knew you’d pass one.',
    crown: 'Thirty days. I’m only wearing it because you earned it.',
    nightcap: 'Five more minutes…',
    detective: 'The interface was administratively down all along.',
    party: 'Every punch on the pass. That’s a party.',
    bowtie: 'Formal wear. Layer 7.',
    shades: 'Bright link lights today.',
    scarf: 'Seven days warm.',
    goggles: 'Port 443, gone in a second.',
    medal: 'Ten tickets. Zero left in the queue.',
    mug: 'Careful, it’s hot.',
    tester: 'Pin 3 is fine. Pin 6 is not.',
    flag: 'Clear to proceed.',
    lantern: 'It’s quiet out there tonight.',
    trophy: 'Ninety percent. Ninety!',
    platform: 'Mind the gap between /24 and /25.',
    servers: 'Do you hear the fans? I like the fans.',
    nighttrain: 'I love this part of the ride.',
    desk: 'Pass me the crimper.',
    summit: 'You can see the whole map from here.',
  };
  const lines = SLOTS.flatMap(({ slot }) => (o[slot] && about[o[slot]!] ? [about[o[slot]!]!] : []));
  const pool = [...lines, 'Hello, neighbor.', 'Did we study today?', 'My uptime is excellent.'];
  return pool[n % pool.length];
}
