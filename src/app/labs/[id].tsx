// One guided lab: diagram, scenario, live task checklist, hints, AI coach, terminal.

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TermLine, Terminal } from '../../components/Terminal';
import { Topology } from '../../components/Topology';
import { Button, Card, Chip, FadeIn, Row, Txt } from '../../components/legacy';
import { LABS } from '../../data/labs';
import { useHaptics } from '../../hooks/useHaptics';
import { useSettings } from '../../hooks/useSettings';
import { useTheme } from '../../hooks/useTheme';
import { aiErrorMessage, labHint } from '../../lib/ai';
import { logActivity, markLabDone } from '../../lib/db';
import { IosSession } from '../../lib/ios/cli';
import { runningConfig } from '../../lib/ios/show';
import { DeviceState } from '../../lib/ios/types';
import { XP } from '../../lib/scoring';
import { radius, space } from '../../lib/theme';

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessions, tick],
  );
  const results = useMemo(() => lab?.tasks.map((t) => t.check(states)) ?? [], [lab, states]);
  const allDone = results.length > 0 && results.every(Boolean);

  if (!lab) return null;

  const afterCommand = async () => {
    setTick((t) => t + 1);
    const nowDone = lab.tasks.every((t) => t.check(states));
    if (nowDone && !celebrated) {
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
      setCoach(
        await labHint({ goal: `${lab.scenario}\n\nTasks not done yet:\n${remaining}`, config, eli15: settings.eli15 }),
      );
    } catch (e) {
      setCoach(`⚠️ ${aiErrorMessage(e)}`);
    } finally {
      setCoachLoading(false);
    }
  };

  const welcome: TermLine[] = [{ text: `Connected to ${active}. Press Return to get started.`, kind: 'output' }];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <Stack.Screen options={{ title: lab.title }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: space.xxl }} keyboardShouldPersistTaps="handled">
          <Card>
            <Topology topology={lab.topology} />
            <Txt>{lab.scenario}</Txt>
          </Card>

          {allDone && (
            <FadeIn>
              <Card style={{ borderColor: colors.success, borderWidth: 2, alignItems: 'center' }} accessibilityLiveRegion="polite">
                <Txt style={{ fontSize: 40 }}>🎉</Txt>
                <Txt variant="heading" color={colors.success}>
                  Lab complete!
                </Txt>
                <Txt muted center variant="caption">
                  +{XP.labComplete} XP the first time. Try “show running-config” to review what you built.
                </Txt>
              </Card>
            </FadeIn>
          )}

          <Card>
            <Txt variant="label">
              Tasks ({results.filter(Boolean).length}/{lab.tasks.length})
            </Txt>
            {lab.tasks.map((t, i) => (
              <Row key={i} accessible accessibilityLabel={`${t.text}: ${results[i] ? 'done' : 'not done'}`}>
                <Ionicons name={results[i] ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={results[i] ? colors.success : colors.textMuted} />
                <Txt variant="caption" style={{ flex: 1, textDecorationLine: results[i] ? 'line-through' : 'none' }} muted={results[i]}>
                  {t.text}
                </Txt>
              </Row>
            ))}
          </Card>

          {deviceNames.length > 1 && (
            <Row>
              {deviceNames.map((n) => (
                <Chip key={n} label={n} selected={active === n} onPress={() => setActive(n)} />
              ))}
            </Row>
          )}
          <Terminal
            key={`${active}-${resetKey}`}
            session={sessions[active]}
            lines={lines[active] ?? welcome}
            setLines={(l) => setLines((prev) => ({ ...prev, [active]: l }))}
            onCommand={afterCommand}
          />

          <Card alt>
            {lab.hints.slice(0, hintsShown).map((h, i) => (
              <Txt key={i} variant="caption">
                💡 {h}
              </Txt>
            ))}
            {coach && (
              <View style={{ backgroundColor: colors.card, borderRadius: radius.md, padding: space.md, gap: 4 }}>
                <Txt variant="caption" color={colors.ai} style={{ fontWeight: '700' }}>
                  ✨ Lab coach
                </Txt>
                <Txt variant="caption">{coach}</Txt>
              </View>
            )}
            <Row style={{ flexWrap: 'wrap' }}>
              {hintsShown < lab.hints.length && (
                <Button small kind="secondary" title={hintsShown ? 'Another hint' : 'Show a hint'} onPress={() => setHintsShown(hintsShown + 1)} />
              )}
              <Button small kind="secondary" title="Ask the lab coach" icon="✨" loading={coachLoading} onPress={askCoach} />
            </Row>
          </Card>

          <Button
            kind="ghost"
            title="Reset lab"
            onPress={() => {
              setResetKey((k) => k + 1);
              setLines({});
              setTick((t) => t + 1);
              setCelebrated(false);
              setCoach(null);
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
