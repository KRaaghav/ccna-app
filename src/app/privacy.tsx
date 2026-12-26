// The privacy policy, in the app so it always opens, even offline. Keep it in
// step with docs/privacy.html.

import React from 'react';
import { View } from 'react-native';
import { Screen, Txt } from '../components/ui';
import { aiConfigured } from '../lib/ai';
import { space } from '../theme';

const PARTS: { title: string; body: string[]; ai?: boolean }[] = [
  {
    title: 'The short version',
    body: ['Uplink has no ads, no analytics and no tracking. There’s no login, and your study progress stays on your device.'],
  },
  {
    title: 'What stays on your device',
    body: [
      'Your answers, scores, streaks, flashcards, bookmarks, settings and any questions you add are stored only on this device. We can’t see them. If you save a backup file, it goes wherever you choose to put it.',
      'If you made an account in an earlier version, its name is stored only on this device. Passwords and recovery codes are stored as salted hashes, never as plain text, and are never sent to us. We can’t reset a password for you. Deleting an account removes it and its progress from the device.',
    ],
  },
  {
    title: 'AI features',
    ai: true,
    body: [
      'When you use “Explain this”, the AI tutor, AI practice or “Check my work” in a lab, the app sends the question and answers, your chat messages, or your lab setup to our server. The server passes it to Anthropic’s Claude API to write a reply. We don’t store your messages. Please don’t type personal information into the chat.',
      'Each request includes a random ID made by the app. It is used only to count your daily limit, isn’t linked to your name, and the counts are deleted after about two days.',
    ],
  },
  {
    title: 'When the app goes online',
    body: ['Links to GitHub open only when you tap them. A problem report on GitHub is public, and GitHub’s own privacy policy applies there.'],
  },
  {
    title: 'Reminders',
    body: ['If you turn on study reminders in the phone app, they are scheduled on your device. Nothing is sent to us.'],
  },
  {
    title: 'Age',
    body: ['Uplink is a study tool for teens and adults. We don’t knowingly collect personal information from anyone.'],
  },
  {
    title: 'Changes and questions',
    body: ['If this policy changes, this page is updated. Questions? Use “Report a problem” in Settings.', 'Uplink is not affiliated with or endorsed by Cisco. CCNA is a trademark of Cisco Systems.'],
  },
];

export default function Privacy() {
  return (
    <Screen>
      <Txt variant="footnote" tone="secondary">
        Last updated: December 24, 2026
      </Txt>
      {PARTS.filter((p) => !p.ai || aiConfigured()).map((p) => (
        <View key={p.title} style={{ gap: space.xs }}>
          <Txt variant="title3" accessibilityRole="header">
            {p.title}
          </Txt>
          {p.body.map((t) => (
            <Txt key={t} variant="body">
              {t}
            </Txt>
          ))}
        </View>
      ))}
    </Screen>
  );
}
