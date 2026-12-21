// One guided lab: diagram, scenario, live task checklist, hints, AI coach and terminal.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { TermLine, Terminal } from '../../components/Terminal';
import { Topology } from '../../components/Topology';
import { Button, Card, Icon, Screen, Segmented, Txt } from '../../components/ui';
import { LABS } from '../../data/labs';
import { useHaptics } from '../../hooks/useHaptics';
import { useSettings } from '../../hooks/useSettings';
import { aiErrorMessage, labHint } from '../../lib/ai';
import { logActivity, markLabDone } from '../../lib/db';
import { IosSession } from '../../lib/ios/cli';
import { runningConfig } from '../../lib/ios/show';
import { DeviceState } from '../../lib/ios/types';
import { XP } from '../../lib/scoring';
import { radius, space, useTheme } from '../../theme';

function boot(labId: string): Record<string, IosSession> {
  const lab = LABS.find((l) => l.id === labId)!;
  const out: Record<string, IosSession> = {};
  for (const dev of lab.devices) {
    const s = new IosSession({ kind: dev.kind, hostname: dev.name, connected: dev.connected });
    for (const cmd of dev.setup ?? []) s.execute(cmd);
    s.history = [];
    s.mode = 'user';
    out[dev.name] = s;
  }
  return out;
}

export default function LabScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lab = LABS.find((l) => l.id === id);
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { settings } = useSettings();
  const haptics = useHaptics();
  const [resetKey, setResetKey] = useState(0);
  // A new resetKey rebuilds the devices from scratch.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sessions = useMemo(() => (lab ? boot(lab.id) : {}), [lab, resetKey]);
  const deviceNames = Object.keys(sessions);
  const [active, setActive] = useState(deviceNames[0]);
  const [lines, setLines] = useState<Record<string, TermLine[]>>({});
  const [tick, setTick] = useState(0); // bump to re-run checks
  const [hintsShown, setHintsShown] = useState(0);
  const [coach, setCoach] = useState<string | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [celebrated, setCelebrated] = useState(false);

  const states = useMemo(
    () => Object.fromEntries(Object.entries(sessions).map(([k, s]) => [k, s.d])) as Record<string, DeviceState>,
    // Devices are mutated in place by commands; `tick` re-runs the checks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessions, tick],
  );
  const results = useMemo(() => lab?.tasks.map((t) => t.check(states)) ?? [], [lab, states]);
  const doneCount = results.filter(Boolean).length;
  const allDone = results.length > 0 && doneCount === results.length;

  if (!lab) return null;

  const afterCommand = async () => {
    const before = results.filter(Boolean).length;
    setTick((t) => t + 1);
    const after = lab.tasks.filter((t) => t.check(states)).length;
    if (after > before) haptics.select();
    if (after === lab.tasks.length && !celebrated) {
      setCelebrated(true);
      haptics.success();
      if (await markLabDone(db, lab.id)) await logActivity(db, { xp: XP.labComplete });
    }
  };

  const askCoach = async () => {
    setCoachLoading(true);
    try {
      const config = Object.entries(sessions)
        .map(([name, s]) => `=== ${name} ===\n${runningConfig(s.d).slice(4).join('\n')}`)
        .join('\n\n');
      const remaining = lab.tasks.filter((_, i) => !results[i]).map((t) => `- ${t.text}`).join('\n');
      setCoach(await labHint({ goal: `${lab.scenario}\n\nTasks not done yet:\n${remaining}`, config, eli15: settings.eli15 }));
    } catch (e) {
      setCoach(aiErrorMessage(e));
    } finally {
      setCoachLoading(false);
    }
  };

  const welcome: TermLine[] = [{ text: `Connected to ${active}. Type "enable" to begin.`, kind: 'output' }];

  return (
    <Screen keyboard>
      <Stack.Screen options={{ title: lab.title }} />
      <Card style={{ gap: space.sm }}>
        <Topology topology={lab.topology} />
        <Txt variant="callout">{lab.scenario}</Txt>
      </Card>

      {allDone && (
        <Animated.View
          entering={ZoomIn.springify().damping(14)}
          accessibilityLiveRegion="polite"
          style={{ backgroundColor: colors.successSoft, borderRadius: radius.lg, padding: space.lg, alignItems: 'center', gap: 4 }}
        >
          <Icon name="trophy" solid size={40} color={colors.success} />
          <Txt variant="title2" tone="success">
            Lab complete!
          </Txt>
          <Txt variant="footnote" tone="secondary" center>
            +{XP.labComplete} XP the first time. Run “show running-config” to review what you built.
          </Txt>
        </Animated.View>
      )}

      <Card style={{ gap: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt variant="headline" style={{ flex: 1 }}>
            Tasks
          </Txt>
          <Txt variant="subhead" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
            {doneCount}/{lab.tasks.length}
          </Txt>
        </View>
        {lab.tasks.map((t, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: space.xs, alignItems: 'flex-start', minHeight: 28 }} accessible accessibilityLabel={`${t.text}: ${results[i] ? 'done' : 'not done'}`}>
            {results[i] ? (
              <Animated.View entering={ZoomIn}>
                <Icon name="checkCircle" solid size={22} color={colors.success} />
              </Animated.View>
            ) : (
              <Icon name="checkCircle" size={22} color={colors.textTertiary} />
            )}
            <Txt variant="subhead" tone={results[i] ? 'secondary' : 'primary'} style={{ flex: 1, textDecorationLine: results[i] ? 'line-through' : 'none' }}>
              {t.text}
            </Txt>
          </View>
        ))}
      </Card>

      {deviceNames.length > 1 && (
        <Segmented label="Device" value={active} onChange={setActive} options={deviceNames.map((n) => ({ value: n, label: n }))} />
      )}
      <Terminal
        key={`${active}-${resetKey}`}
        session={sessions[active]}
        lines={lines[active] ?? welcome}
        setLines={(l) => setLines((prev) => ({ ...prev, [active]: l }))}
        onCommand={afterCommand}
      />

      <Card muted style={{ gap: space.sm }}>
        {lab.hints.slice(0, hintsShown).map((h, i) => (
          <Animated.View key={i} entering={FadeIn} style={{ flexDirection: 'row', gap: space.xs }}>
            <Icon name="bulb" solid size={18} color={colors.warning} />
            <Txt variant="callout" style={{ flex: 1 }}>
              {h}
            </Txt>
          </Animated.View>
        ))}
        {coach && (
          <Animated.View entering={FadeInDown} style={{ backgroundColor: colors.surface, borderRadius: radius.md, padding: space.sm, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="sparkles" solid size={16} color={colors.ai} />
              <Txt variant="footnote" tone="ai" weight="700">
                Lab coach
              </Txt>
            </View>
            <Txt variant="callout">{coach}</Txt>
          </Animated.View>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {hintsShown < lab.hints.length && (
            <Button size="md" full={false} kind="secondary" icon="bulb" title={hintsShown ? 'Another hint' : 'Show a hint'} onPress={() => setHintsShown(hintsShown + 1)} />
          )}
          <Button size="md" full={false} kind="secondary" icon="sparkles" title="Ask the lab coach" loading={coachLoading} onPress={askCoach} />
        </View>
      </Card>

      <Button
        kind="tertiary"
        icon="refresh"
        title="Reset lab"
        onPress={() => {
          setResetKey((k) => k + 1);
          setLines({});
          setTick((t) => t + 1);
          setCelebrated(false);
          setCoach(null);
        }}
      />
    </Screen>
  );
}
