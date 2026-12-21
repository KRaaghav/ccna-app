// Free-play terminal with a router and a switch.

import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TermLine, Terminal } from '../components/Terminal';
import { Button, Card, Chip, Row, Txt } from '../components/legacy';
import { useTheme } from '../hooks/useTheme';
import { IosSession } from '../lib/ios/cli';
import { space } from '../lib/theme';

const WELCOME: TermLine[] = [
  { text: 'Uplink IOS simulator. Type "?" for help, or tap the hint chips.', kind: 'output' },
  { text: 'Try: enable → configure terminal → hostname R1', kind: 'output' },
  { text: '', kind: 'output' },
];

export default function Simulator() {
  const { colors } = useTheme();
  const [which, setWhich] = useState<'router' | 'switch'>('router');
  const [version, setVersion] = useState(0);
  const sessions = useMemo(
    () => ({ router: new IosSession({ kind: 'router', hostname: 'R1' }), switch: new IosSession({ kind: 'switch', hostname: 'SW1' }) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [version],
  );
  const [lines, setLines] = useState<Record<string, TermLine[]>>({ router: WELCOME, switch: WELCOME });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md }} keyboardShouldPersistTaps="handled">
          <Row>
            <Chip label="🔁 Router R1" selected={which === 'router'} onPress={() => setWhich('router')} />
            <Chip label="🔀 Switch SW1" selected={which === 'switch'} onPress={() => setWhich('switch')} />
          </Row>
          <Terminal
            key={`${which}-${version}`}
            session={sessions[which]}
            lines={lines[which]}
            setLines={(l) => setLines((prev) => ({ ...prev, [which]: l }))}
            height={380}
          />
          <Card alt>
            <Txt variant="caption" muted>
              Practice tip: abbreviations work (“sh ip int br”), “?” lists options, ⇥ completes a word, ↑ recalls history.
              This is a learning simulator — it covers common CCNA commands, not every IOS feature.
            </Txt>
          </Card>
          <Button
            kind="ghost"
            title="Reset devices"
            onPress={() => {
              setVersion((v) => v + 1);
              setLines({ router: WELCOME, switch: WELCOME });
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
