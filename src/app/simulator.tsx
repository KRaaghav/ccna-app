// Free-play terminal with a router and a switch.

import { Stack } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { DeviceTabs, Rack, Unit } from '../components/Rack';
import { LightStatusBar } from '../components/LightStatusBar';
import { TermLine, Terminal } from '../components/Terminal';
import { Button, Screen, Txt } from '../components/ui';
import { IosSession } from '../lib/ios/cli';
import { font, space, useTheme } from '../theme';

const WELCOME: TermLine[] = [
  { text: 'Uplink IOS simulator. Type "?" for help, or tap the word hints.', kind: 'output' },
  { text: 'Try: enable → configure terminal → hostname R1', kind: 'output' },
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

  return (
    <Screen keyboard background={colors.rack}>
      <LightStatusBar />
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.rack }, headerTintColor: colors.onRack, headerTitleStyle: { color: colors.onRack, fontFamily: font.black } }} />
      <Rack>
        <Unit color="#34434F">
          <View style={{ paddingVertical: space.sm, gap: space.sm }}>
            <DeviceTabs names={['Router R1', 'Switch SW1']} active={which === 'router' ? 'Router R1' : 'Switch SW1'} onChange={(n) => setWhich(n === 'Router R1' ? 'router' : 'switch')} />
            <View style={{ marginHorizontal: -10 }}>
              <Terminal
                key={`${which}-${version}`}
                session={sessions[which]}
                lines={lines[which]}
                setLines={(l) => setLines((prev) => ({ ...prev, [which]: l }))}
                height={380}
              />
            </View>
          </View>
        </Unit>
      </Rack>
      <Txt variant="callout" color={colors.onRack}>
        Abbreviations work (“sh ip int br”), “?” lists options, ⇥ completes a word and ↑ recalls history. This practice
        simulator covers common CCNA commands, not every IOS feature.
      </Txt>
      <Button
        size="md"
        kind="secondary"
        icon="refresh"
        title="Reset devices"
        onPress={() => {
          setVersion((v) => v + 1);
          setLines({ router: WELCOME, switch: WELCOME });
        }}
      />
    </Screen>
  );
}
