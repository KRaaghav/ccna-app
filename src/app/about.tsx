import Constants from 'expo-constants';
import { router } from 'expo-router';
import React from 'react';
import { Image, View } from 'react-native';
import { Card, Icon, ListGroup, ListRow, Screen, SectionHeader, Txt } from '../components/ui';
import { openLink } from '../lib/openLink';
import { openReport } from '../lib/report';
import { radius, space, useTheme } from '../theme';

const DISCLAIMER = 'This app is not affiliated with or endorsed by Cisco. CCNA is a trademark of Cisco Systems.';
const SOURCE_URL = 'https://github.com/KRaaghav/ccna-app';

export default function About() {
  const { colors } = useTheme();
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: space.xs, paddingVertical: space.md }}>
        <Image source={require('../../assets/icon.png')} style={{ width: 88, height: 88, borderRadius: radius.xl }} accessibilityLabel="Uplink app icon" />
        <Txt variant="title1">Uplink</Txt>
        <Txt variant="subhead" tone="secondary">
          Version {Constants.expoConfig?.version ?? '1.0.0'}
        </Txt>
        <Txt variant="callout" center>
          A free study app for the CCNA 200-301 exam. No ads and no paywall.
        </Txt>
      </View>

      <Card style={{ backgroundColor: colors.warningSoft, borderColor: colors.warningSoft }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Icon name="info" color={colors.warning} />
          <Txt variant="headline">Disclaimer</Txt>
        </View>
        <Txt variant="callout">{DISCLAIMER}</Txt>
        <Txt variant="footnote" tone="secondary">
          All questions, flashcards and labs are original. Practice scores are estimates and don’t guarantee a result on the real exam.
        </Txt>
      </Card>

      <SectionHeader title="Privacy" />
      <Card style={{ gap: space.xs }}>
        {[
          'Your progress is stored only on your device.',
          'Accounts exist only on this device. There’s no tracking, ads or analytics.',
          'AI features send only the question, answers, your chat message or lab config. Never your name or other personal info.',
          'A random install ID is used only for the daily AI limit.',
        ].map((t) => (
          <View key={t} style={{ flexDirection: 'row', gap: space.xs }}>
            <Icon name="checkCircle" size={20} color={colors.success} />
            <Txt variant="callout" style={{ flex: 1 }}>
              {t}
            </Txt>
          </View>
        ))}
      </Card>
      <ListGroup>
        <ListRow icon="shield" title="Full privacy policy" onPress={() => router.push('/privacy')} />
        <ListRow icon="flag" title="Report a problem" subtitle="Opens a form on GitHub" onPress={() => openReport()} />
        <ListRow icon="code" title="Source code" subtitle="github.com/KRaaghav/ccna-app" onPress={() => openLink(SOURCE_URL)} />
      </ListGroup>
      <Txt variant="footnote" tone="secondary" center>
        Made by a student who passed the CCNA, to make studying faster and less boring. The music was written for Uplink.
      </Txt>
    </Screen>
  );
}
