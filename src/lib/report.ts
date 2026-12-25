// "Report a mistake": opens a GitHub form with the question already filled in.
// Nothing about the person or their progress is included.

import * as Linking from 'expo-linking';
import { showAlert } from './alert';
import { Question } from './types';

const ISSUES = 'https://github.com/KRaaghav/ccna-app/issues/new';

export function reportUrl(q?: Pick<Question, 'id' | 'question'>): string {
  const title = q ? `Question ${q.id}` : 'Problem in Uplink';
  const body = q ? `Question: ${q.question}\n\nWhat looks wrong:\n` : 'What happened:\n\nWhat you expected:\n\nPhone or browser:\n';
  return `${ISSUES}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}

export function openReport(q?: Pick<Question, 'id' | 'question'>) {
  showAlert('Open GitHub?', `The form is on GitHub, a separate website, and needs a free account there. Reports are public, so leave out personal details.${q ? ' The question is filled in for you.' : ''}`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Open GitHub', onPress: () => Linking.openURL(reportUrl(q)).catch(() => showAlert('Couldn’t open GitHub', 'Check your connection and try again.')) },
  ]);
}
