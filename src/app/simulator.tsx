// Free-play terminal with a router and a switch.

import React, { useMemo, useState } from 'react';
import { TermLine, Terminal } from '../components/Terminal';
import { Button, Card, Screen, Segmented, Txt } from '../components/ui';
import { IosSession } from '../lib/ios/cli';

const WELCOME: TermLine[] = [
  { text: 'Uplink IOS simulator. Type "?" for help, or tap the word hints.', kind: 'output' },
  { text: 'Try: enable → configure terminal → hostname R1', kind: 'output' },
  { text: '', kind: 'output' },
];

export default function Simulator() {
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
    <Screen keyboard>
      <Segmented
        label="Device"
        value={which}
        onChange={setWhich}
        options={[
          { value: 'router', label: 'Router R1' },
          { value: 'switch', label: 'Switch SW1' },
        ]}
      />
      <Terminal
        key={`${which}-${version}`}
        session={sessions[which]}
        lines={lines[which]}
        setLines={(l) => setLines((prev) => ({ ...prev, [which]: l }))}
        height={380}
      />
      <Card muted>
        <Txt variant="footnote" tone="secondary">
          Abbreviations work (“sh ip int br”), “?” lists options, ⇥ completes a word and ↑ recalls history. This practice
          simulator covers common CCNA commands, not every IOS feature.
        </Txt>
      </Card>
      <Button
        kind="tertiary"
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
