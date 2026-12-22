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
}

export type GearSlot = 'hat' | 'extra';
export type GearId =
  | 'headset' | 'beanie' | 'hardhat' | 'conductor' | 'party' | 'wizard' | 'grad' | 'crown'
  | 'bowtie' | 'shades' | 'scarf' | 'goggles';

export interface Gear {
  id: GearId;
  slot: GearSlot;
  title: string;
  how: string;
  stat: keyof LockerStats;
  need: number;
}

export const GEAR: Gear[] = [
  { id: 'headset', slot: 'hat', title: 'Help desk headset', how: 'Finish a lab', stat: 'labs', need: 1 },
  { id: 'beanie', slot: 'hat', title: 'Server room beanie', how: 'Reach a 3-day streak', stat: 'longestStreak', need: 3 },
  { id: 'conductor', slot: 'hat', title: 'Conductor cap', how: 'Pass 5 stops', stat: 'stops', need: 5 },
  { id: 'hardhat', slot: 'hat', title: 'Cable crew hard hat', how: 'Finish 4 labs', stat: 'labs', need: 4 },
  { id: 'party', slot: 'hat', title: 'Party hat', how: 'Fill a weekly pass', stat: 'passes', need: 1 },
  { id: 'wizard', slot: 'hat', title: 'Subnet wizard hat', how: 'Solve 50 subnets', stat: 'subnets', need: 50 },
  { id: 'grad', slot: 'hat', title: 'Graduation cap', how: 'Score 82% on a mock exam', stat: 'bestExam', need: 82 },
  { id: 'crown', slot: 'hat', title: 'Crown', how: 'Reach a 30-day streak', stat: 'longestStreak', need: 30 },
  { id: 'bowtie', slot: 'extra', title: 'Bow tie', how: 'Learn 25 flashcards', stat: 'cards', need: 25 },
  { id: 'shades', slot: 'extra', title: 'Shades', how: 'Reach level 5', stat: 'level', need: 5 },
  { id: 'scarf', slot: 'extra', title: 'Winter scarf', how: 'Reach a 7-day streak', stat: 'longestStreak', need: 7 },
  { id: 'goggles', slot: 'extra', title: 'Speed goggles', how: 'Score 400 in Port Rush', stat: 'rushBest', need: 400 },
];

export const unlocked = (g: Gear, s: LockerStats) => s[g.stat] >= g.need;
export const unlockedIds = (s: LockerStats): GearId[] => GEAR.filter((g) => unlocked(g, s)).map((g) => g.id);
