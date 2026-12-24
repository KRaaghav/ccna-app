// One guided lab: diagram, scenario, live task checklist, hints, AI coach and terminal.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useMemo, useState } from 'react';
import { Keyboard, Modal, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Confetti } from '../../components/Confetti';
import { LightStatusBar } from '../../components/LightStatusBar';
import { Mascot } from '../../components/Mascot';
import { DeviceTabs, Rack, Unit } from '../../components/Rack';
import { TicketTop } from '../../components/TicketTop';
import { TermLine, Terminal } from '../../components/Terminal';
import { Topology } from '../../components/Topology';
import { Button, Icon, Screen, Txt } from '../../components/ui';
import { LABS } from '../../data/labs';
import { benchById, isTicket, TICKETS } from '../../data/tickets';
import { useHaptics } from '../../hooks/useHaptics';
import { useSettings } from '../../hooks/useSettings';
import { aiConfigured, aiErrorMessage, labHint } from '../../lib/ai';
import { getLabsDone, logActivity, markLabDone } from '../../lib/db';
import { IosSession } from '../../lib/ios/cli';
import { runningConfig } from '../../lib/ios/show';
import { DeviceState } from '../../lib/ios/types';
import { onlineLine } from '../../lib/labView';
import { XP } from '../../lib/scoring';
import { font, space, useTheme } from '../../theme';

function boot(labId: string): Record<string, IosSession> {
  const lab = benchById(labId)!;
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
  // Moving on to the next lab starts it fresh.
  return <LabBench key={id} id={id} />;
}

function LabBench({ id }: { id: string }) {
  const lab = benchById(id);
  const ticket = lab && isTicket(lab) ? lab.ticket : undefined;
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
  const [won, setWon] = useState<{ xp: number } | null>(null);
  const [finished, setFinished] = useState<Set<string>>(new Set());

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
    // Finishing the last task gets the win below instead.
    if (after > before && after < lab.tasks.length) haptics.right();
    if (after === lab.tasks.length && !celebrated) {
      setCelebrated(true);
      haptics.win();
      const first = await markLabDone(db, lab.id);
      if (first) await logActivity(db, { xp: XP.labComplete });
      setFinished(await getLabsDone(db));
      Keyboard.dismiss();
      setWon({ xp: first ? XP.labComplete : 0 });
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

  const nextTask = results.indexOf(false);
  const nextLab = (ticket ? TICKETS : LABS).find((l) => l.id !== lab.id && !finished.has(l.id));

  return (
    <Screen keyboard background={colors.rack}>
      <LightStatusBar />
      <Stack.Screen options={{ title: lab.title, headerStyle: { backgroundColor: colors.rack }, headerTintColor: colors.onRack, headerTitleStyle: { color: colors.onRack, fontFamily: font.black } }} />
      <Topology topology={lab.topology} up={allDone} devices={deviceNames} active={active} onPick={setActive} />
      {ticket && (
        <View style={{ borderRadius: 6, overflow: 'hidden', backgroundColor: colors.plate }}>
          <TicketTop n={TICKETS.findIndex((t) => t.id === lab.id) + 1} from={ticket.from} closed={allDone} />
          <Txt variant="headline" color={colors.plateInk} style={{ padding: space.md }}>
            “{ticket.says}”
          </Txt>
        </View>
      )}
      <Txt variant="body" color={colors.onRack}>
        {lab.scenario}
      </Txt>

      <Rack>
        <Unit>
          <View style={{ paddingVertical: space.sm, gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Txt variant="title3" color={colors.plateInk} accessibilityRole="header" style={{ flex: 1 }}>
                {ticket ? 'Is it fixed?' : 'Tasks'}
              </Txt>
              <Txt variant="headline" color={colors.plateInk} style={{ fontVariant: ['tabular-nums'] }}>
                {doneCount} of {lab.tasks.length}
              </Txt>
            </View>
            {lab.tasks.map((t, i) => {
              const on = results[i];
              return (
                <View key={i} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start', paddingVertical: 3 }} accessible accessibilityLabel={`${t.text}: ${on ? 'done' : 'not done'}`}>
                  <Animated.View
                    key={on ? 'on' : 'off'}
                    entering={on ? ZoomIn.springify() : undefined}
                    style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#0B7F43' : 'transparent', borderWidth: on ? 0 : 3, borderColor: i === nextTask ? '#C40026' : '#8D8C81' }}
                  >
                    {on && <Icon name="check" solid size={14} color="#FFFFFF" />}
                  </Animated.View>
                  <Txt variant="callout" weight={i === nextTask ? '700' : '400'} color={on ? colors.plateMuted : colors.plateInk} style={{ flex: 1 }}>
                    {t.text}
                  </Txt>
                </View>
              );
            })}
          </View>
        </Unit>

        <Unit color="#34434F">
          <View style={{ paddingVertical: space.sm, gap: space.sm }}>
            {deviceNames.length > 1 && <DeviceTabs names={deviceNames} active={active} onChange={setActive} />}
            {/* What to do next stays right above the prompt, where you're typing. */}
            <Animated.View key={doneCount} entering={doneCount ? FadeInDown.duration(260) : undefined} accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name={allDone ? 'checkCircle' : 'flag'} solid size={22} color={allDone ? '#4FE09B' : colors.cta} />
              <Txt variant="callout" weight="700" color="#FFFFFF" style={{ flex: 1 }}>
                {allDone ? (ticket ? 'Fixed' : 'All tasks done') : ticket ? 'Look around with show commands, then fix it' : lab.tasks[nextTask]?.text}
              </Txt>
            </Animated.View>
            <View style={{ marginHorizontal: -10 }}>
              <Terminal
                key={`${active}-${resetKey}`}
                session={sessions[active]}
                lines={lines[active] ?? welcome}
                setLines={(l) => setLines((prev) => ({ ...prev, [active]: l }))}
                onCommand={afterCommand}
              />
            </View>
          </View>
        </Unit>

        {(hintsShown > 0 || coach) && (
          <Unit>
            <View style={{ paddingVertical: space.sm, gap: space.sm }}>
              {lab.hints.slice(0, hintsShown).map((h, i) => (
                <Animated.View key={i} entering={FadeIn} style={{ flexDirection: 'row', gap: space.xs }}>
                  <Icon name="bulb" solid size={20} color="#8A4F00" />
                  <Txt variant="callout" color={colors.plateInk} style={{ flex: 1 }}>
                    {h}
                  </Txt>
                </Animated.View>
              ))}
              {coach && (
                <Animated.View entering={FadeInDown} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
                  <Mascot size={46} mood="thinking" />
                  <View style={{ flex: 1 }}>
                    <Txt variant="footnote" color="#5A2A78" weight="700">
                      Lab coach
                    </Txt>
                    <Txt variant="callout" color={colors.plateInk}>
                      {coach}
                    </Txt>
                  </View>
                </Animated.View>
              )}
            </View>
          </Unit>
        )}
      </Rack>

      <View style={{ gap: space.xs }}>
        {hintsShown < lab.hints.length && <Button size="md" kind="secondary" icon="bulb" title={hintsShown ? 'Another hint' : 'Show a hint'} onPress={() => setHintsShown(hintsShown + 1)} />}
        {aiConfigured() ? (
          <Button size="md" kind="secondary" icon="sparkles" title="Ask the lab coach" loading={coachLoading} onPress={askCoach} />
        ) : (
          <Button size="md" kind="secondary" icon="chat" title="Ask Pip about this" onPress={() => router.push({ pathname: '/tutor', params: { q: lab.title } })} />
        )}
        <Button
          size="md"
          kind="secondary"
          icon="refresh"
          title={ticket ? 'Start over' : 'Reset lab'}
          onPress={() => {
            setResetKey((k) => k + 1);
            setLines({});
            setTick((t) => t + 1);
            setCelebrated(false);
            setCoach(null);
          }}
        />
      </View>

      {won && (
        <Modal visible animationType="fade" onRequestClose={() => setWon(null)}>
          <SafeAreaView style={{ flex: 1, backgroundColor: colors.rack, padding: space.xl, gap: space.lg }}>
            <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg }}>
              <Mascot size={130} mood="cheer" />
              <Txt variant="largeTitle" color={colors.onRack} center accessibilityRole="header">
                {ticket ? 'Ticket closed' : onlineLine(deviceNames)}
              </Txt>
              {ticket && (
                <View style={{ alignSelf: 'stretch', borderRadius: 6, padding: space.md, gap: 4, backgroundColor: colors.plate }}>
                  <Txt variant="headline" color={colors.plateInk}>
                    What was wrong
                  </Txt>
                  <Txt variant="callout" color={colors.plateInk}>
                    {ticket.cause}
                  </Txt>
                </View>
              )}
              <View style={{ alignSelf: 'stretch' }}>
                <Topology topology={lab.topology} up />
              </View>
              <Txt variant="headline" color={colors.onRack} center>
                {won.xp ? `+${won.xp} XP` : 'You’ve earned the XP for this one before'}
              </Txt>
            </ScrollView>
            <View style={{ gap: space.xs }}>
              {nextLab && (
                <Button
                  title={`Next: ${nextLab.title}`}
                  onPress={() => {
                    setWon(null);
                    router.replace({ pathname: '/labs/[id]', params: { id: nextLab.id } });
                  }}
                />
              )}
              <Button kind={nextLab ? 'secondary' : 'primary'} title={ticket ? 'Look at the fix' : 'Look at what I built'} onPress={() => setWon(null)} />
            </View>
          </SafeAreaView>
          <Confetti />
        </Modal>
      )}
    </Screen>
  );
}
