// Free-play terminal with a router and a switch.

import { Stack } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { DeviceTabs, Rack, Unit } from '../components/Rack';
import { LightStatusBar } from '../components/LightStatusBar';
import { TermLine, Terminal } from '../components/Terminal';
import { ListGroup, ListRow, Screen, Txt } from '../components/ui';
import { showAlert } from '../lib/alert';
import { IosSession } from '../lib/ios/cli';
import { font, space, useTheme } from '../theme';

const WELCOME: TermLine[] = [
  { text: 'Not sure where to start? Run these one at a time:', kind: 'output' },
  { text: 'enable', kind: 'output' },
  { text: 'show ip interface brief', kind: 'output' },
  { text: '', kind: 'output' },
];

export default function Simulator() {
  const { colors } = useTheme();
  const [which, setWhich] = useState<'router' | 'switch'>('router');
  const [version, setVersion] = useState(0);
  const sessions = useMemo(
    () => ({ router: new IosSession({ kind: 'router', hostname: 'R1' }), switch: new IosSession({ kind: 'switch', hostname: 'SW1' }) }),
    // A new version means "reset both devices".
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [version],
  );
  const [lines, setLines] = useState<Record<string, TermLine[]>>({ router: WELCOME, switch: WELCOME });

  const reset = () =>
    showAlert('Reset both devices?', 'Everything you’ve typed on R1 and SW1 is cleared.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          setVersion((v) => v + 1);
          setLines({ router: WELCOME, switch: WELCOME });
        },
      },
    ]);

  return (
    <Screen keyboard background={colors.rack}>
      <LightStatusBar />
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.rack }, headerTintColor: colors.onRack, headerTitleStyle: { color: colors.onRack, fontFamily: font.black } }} />
      <Txt variant="callout" color={colors.onRack}>
        A router and a switch to try commands on. There’s no task and no score. They reset when you leave this screen.
      </Txt>
      <Rack>
        <Unit color="#34434F">
          <View style={{ paddingVertical: space.sm, gap: space.sm }}>
            <Txt variant="headline" color="#FFFFFF" accessibilityRole="header">
              Command line. Type on:
            </Txt>
            <DeviceTabs names={['Router R1', 'Switch SW1']} active={which === 'router' ? 'Router R1' : 'Switch SW1'} onChange={(n) => setWhich(n === 'Router R1' ? 'router' : 'switch')} />
            <View style={{ marginHorizontal: -10 }}>
              <Terminal
                key={`${which}-${version}`}
                session={sessions[which]}
                lines={lines[which]}
                setLines={(l) => setLines((prev) => ({ ...prev, [which]: l }))}
                height={240}
              />
            </View>
          </View>
        </Unit>
      </Rack>
      <Txt variant="footnote" color={colors.onRack}>
        This covers the commands you need for the CCNA, not every command on a real Cisco device. R1 and SW1 aren’t connected to each other here.
      </Txt>
      <ListGroup>
        <ListRow icon="refresh" title="Reset both devices" subtitle="Puts R1 and SW1 back to how they were when you opened this. Asks you first." chevron={false} onPress={reset} />
      </ListGroup>
    </Screen>
  );
}
