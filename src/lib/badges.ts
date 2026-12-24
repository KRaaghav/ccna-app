// Badge definitions. Each badge is a pure check over a stats snapshot.

import type { IconName } from '../components/ui/Icon';
import { LABS } from '../data/labs';
import { TICKETS } from '../data/tickets';
import { MASTERED } from './scoring';
import { Topic, TOPIC_IDS, TOPICS } from './types';

export interface BadgeStats {
  questionsAnswered: number;
  fullExams: number;
  bestExamPercent: number;
  longestStreak: number;
  subnetsSolved: number;
  cardsLearned: number;
  labsCompleted: number;
  /** Repair tickets closed. */
  ticketsFixed: number;
  mastery: Record<Topic, number>;
  dailyChallenges: number;
  studyMinutes: number;
  /** Days on which every daily challenge was finished. */
  dailySweeps: number;
}

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'section';

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  tier: BadgeTier;
  /** For section badges: which exam section's color to use. */
  section?: Topic;
  earned: (s: BadgeStats) => boolean;
}

const SECTION_ICONS: IconName[] = ['globe', 'swap', 'map', 'server', 'shield', 'code'];

export const BADGES: Badge[] = [
  { id: 'first-q', title: 'Link Up', description: 'Answer your first question', icon: 'wifi', tier: 'bronze', earned: (s) => s.questionsAnswered >= 1 },
  { id: 'q-500', title: 'Packet Pusher', description: 'Answer 500 questions', icon: 'database', tier: 'silver', earned: (s) => s.questionsAnswered >= 500 },
  { id: 'q-1500', title: 'Core Router', description: 'Answer 1,500 questions', icon: 'server', tier: 'gold', earned: (s) => s.questionsAnswered >= 1500 },
  { id: 'first-exam', title: 'Full Send', description: 'Finish your first full mock exam', icon: 'academic', tier: 'bronze', earned: (s) => s.fullExams >= 1 },
  { id: 'exam-pass', title: 'Exam Ready', description: 'Score 85%+ on a full mock exam', icon: 'trophy', tier: 'gold', earned: (s) => s.bestExamPercent >= 85 },
  { id: 'streak-7', title: 'Week Online', description: 'Keep a 7-day streak', icon: 'fire', tier: 'silver', earned: (s) => s.longestStreak >= 7 },
  { id: 'streak-30', title: 'Five Nines', description: 'Keep a 30-day streak', icon: 'bolt', tier: 'gold', earned: (s) => s.longestStreak >= 30 },
  { id: 'subnet-100', title: 'Subnet Slayer', description: 'Solve 100 subnet problems', icon: 'calculator', tier: 'silver', earned: (s) => s.subnetsSolved >= 100 },
  { id: 'cards-50', title: 'Memory Bank', description: 'Learn 50 flashcards', icon: 'cards', tier: 'bronze', earned: (s) => s.cardsLearned >= 50 },
  { id: 'cards-200', title: 'Photographic', description: 'Learn 200 flashcards', icon: 'book', tier: 'silver', earned: (s) => s.cardsLearned >= 200 },
  { id: 'lab-1', title: 'Hands On', description: 'Complete a guided lab', icon: 'terminal', tier: 'bronze', earned: (s) => s.labsCompleted >= 1 },
  { id: 'lab-all', title: 'Lab Rat', description: 'Complete every guided lab', icon: 'wrench', tier: 'gold', earned: (s) => s.labsCompleted >= LABS.length },
  { id: 'fix-1', title: 'First Responder', description: 'Close a repair ticket', icon: 'flag', tier: 'bronze', earned: (s) => s.ticketsFixed >= 1 },
  { id: 'fix-all', title: 'Root Cause', description: 'Close every repair ticket', icon: 'shield', tier: 'gold', earned: (s) => s.ticketsFixed >= TICKETS.length },
  { id: 'daily-7', title: 'Daily Driver', description: 'Finish 7 daily quizzes', icon: 'calendar', tier: 'silver', earned: (s) => s.dailyChallenges >= 7 },
  { id: 'daily-sweep', title: 'Clean Sweep', description: 'Finish all 4 daily challenges in one day', icon: 'checkCircle', tier: 'gold', earned: (s) => s.dailySweeps >= 1 },
  { id: 'focus-300', title: 'Deep Focus', description: 'Log 5 hours of focus time', icon: 'clock', tier: 'silver', earned: (s) => s.studyMinutes >= 300 },
  ...TOPIC_IDS.map(
    (t): Badge => ({
      id: `master-${t}`,
      title: `${TOPICS[t].short} Master`,
      description: `Reach ${Math.round(MASTERED * 100)}% mastery in ${TOPICS[t].name}`,
      icon: SECTION_ICONS[t - 1],
      tier: 'section',
      section: t,
      earned: (s) => (s.mastery[t] ?? 0) >= MASTERED,
    }),
  ),
];

export function earnedBadgeIds(s: BadgeStats): string[] {
  return BADGES.filter((b) => b.earned(s)).map((b) => b.id);
}
