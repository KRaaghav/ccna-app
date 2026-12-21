import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import React from 'react';
import { Button, Card, Screen, SectionTitle, Txt } from '../components/legacy';
import { useTheme } from '../hooks/useTheme';

const DISCLAIMER = 'This app is not affiliated with or endorsed by Cisco. CCNA is a trademark of Cisco Systems.';
const PRIVACY_URL = 'https://kraaghav.github.io/ccna-app/privacy.html';

export default function About() {
  const { colors } = useTheme();
  return (
    <Screen edges={[]}>
      <Card style={{ alignItems: 'center' }}>
        <Txt style={{ fontSize: 48 }}>📡</Txt>
        <Txt variant="title">Uplink</Txt>
        <Txt muted>Version {Constants.expoConfig?.version ?? '1.0.0'}</Txt>
        <Txt center>A free study app for the CCNA 200-301 exam. No ads, no paywall, no account.</Txt>
      </Card>

      <Card style={{ borderColor: colors.warning, borderWidth: 1 }}>
        <Txt variant="label">Disclaimer</Txt>
        <Txt>{DISCLAIMER}</Txt>
        <Txt variant="caption" muted>
          All questions, flashcards and labs in this app are original. Scores in this app are practice estimates and
          don’t guarantee a result on the real exam.
        </Txt>
      </Card>

      <SectionTitle>Privacy</SectionTitle>
      <Card>
        <Txt>• Your progress is stored only on your phone.</Txt>
        <Txt>• No account, no tracking, no ads, no analytics.</Txt>
        <Txt>
          • AI features send only the question text, answers, your chat messages or lab config to our server, which
          forwards them to the AI provider. Never your name or other personal info.
        </Txt>
        <Txt>• A random install ID is used only to enforce the daily AI limit.</Txt>
        <Button kind="ghost" title="Full privacy policy" onPress={() => Linking.openURL(PRIVACY_URL)} />
      </Card>

      <SectionTitle>Made by</SectionTitle>
      <Card>
        <Txt>Built by a high school student who passed the CCNA 200-301, to make studying faster and less boring.</Txt>
        <Button kind="ghost" title="Source code on GitHub" onPress={() => Linking.openURL('https://github.com/KRaaghav/ccna-app')} />
      </Card>
    </Screen>
  );
}
