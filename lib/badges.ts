// Badge definitions. Each badge is a pure check over a stats snapshot.

import { LABS } from '../data/labs';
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
  mastery: Record<Topic, number>;
  dailyChallenges: number;
  studyMinutes: number;
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string; // emoji keeps it asset-free
  earned: (s: BadgeStats) => boolean;
}

export const BADGES: Badge[] = [
  { id: 'first-q', title: 'Link Up', description: 'Answer your first question', icon: '🔌', earned: (s) => s.questionsAnswered >= 1 },
  { id: 'q-500', title: 'Packet Pusher', description: 'Answer 500 questions', icon: '📦', earned: (s) => s.questionsAnswered >= 500 },
  { id: 'first-exam', title: 'Full Send', description: 'Finish your first full exam', icon: '🎓', earned: (s) => s.fullExams >= 1 },
  { id: 'exam-pass', title: 'Exam Ready', description: 'Score 85%+ on a full exam', icon: '🏆', earned: (s) => s.bestExamPercent >= 85 },
  { id: 'streak-7', title: 'Week Online', description: 'Keep a 7-day streak', icon: '🔥', earned: (s) => s.longestStreak >= 7 },
  { id: 'streak-30', title: 'Five Nines', description: 'Keep a 30-day streak', icon: '⚡', earned: (s) => s.longestStreak >= 30 },
  { id: 'subnet-100', title: 'Subnet Slayer', description: 'Solve 100 subnet problems', icon: '🧮', earned: (s) => s.subnetsSolved >= 100 },
  { id: 'cards-50', title: 'Memory Bank', description: 'Learn 50 flashcards', icon: '🧠', earned: (s) => s.cardsLearned >= 50 },
  { id: 'lab-1', title: 'Hands On', description: 'Complete a guided lab', icon: '🛠️', earned: (s) => s.labsCompleted >= 1 },
  { id: 'lab-all', title: 'Lab Rat', description: 'Complete every guided lab', icon: '🐀', earned: (s) => s.labsCompleted >= LABS.length },
  { id: 'daily-7', title: 'Daily Driver', description: 'Finish 7 daily challenges', icon: '📅', earned: (s) => s.dailyChallenges >= 7 },
  { id: 'focus-300', title: 'Deep Focus', description: 'Log 5 hours of Pomodoro time', icon: '⏱️', earned: (s) => s.studyMinutes >= 300 },
  ...TOPIC_IDS.map((t) => ({
    id: `master-${t}`,
    title: `${TOPICS[t].short} Master`,
    description: `Reach ${Math.round(MASTERED * 100)}% mastery in ${TOPICS[t].name}`,
    icon: ['🌐', '🔀', '🛣️', '🧰', '🛡️', '🤖'][t - 1],
    earned: (s: BadgeStats) => (s.mastery[t] ?? 0) >= MASTERED,
  })),
];

export function earnedBadgeIds(s: BadgeStats): string[] {
  return BADGES.filter((b) => b.earned(s)).map((b) => b.id);
}
