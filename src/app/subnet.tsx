// Subnet trainer: IPv4, VLSM and IPv6 drills with a timer, best times and a
// step-by-step solution when you miss.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollViewInstance, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Keypad } from '../components/Keypad';
import { Mascot } from '../components/Mascot';
import { BitBoard, BlockRuler, VlsmBar } from '../components/SubnetPictures';
import { Button, Card, ProgressBar, formatDuration, Icon, IconName, Screen, Segmented, Txt } from '../components/ui';
import { useHaptics } from '../hooks/useHaptics';
import { getBestTimes, getDailyStatus, recordSubnetRun } from '../lib/db';
import { goBack } from '../lib/nav';
import { XP } from '../lib/scoring';
import {
  ASK_LABELS,
  checkSubnetAnswer,
  checkV6Answer,
  Difficulty,
  generateSubnetProblem,
  generateV6Problem,
  generateVlsmProblem,
  SubnetProblem,
  V6Problem,
  VlsmProblem,
} from '../lib/subnet';
import { GUTTER, radius, space, type, useTheme } from '../theme';

type Kind = 'ipv4' | 'vlsm' | 'ipv6';
type Problem = { kind: 'ipv4'; p: SubnetProblem } | { kind: 'vlsm'; p: VlsmProblem } | { kind: 'ipv6'; p: V6Problem };

const TITLES: Record<Kind, string> = { ipv4: 'IPv4 Subnetting', vlsm: 'VLSM', ipv6: 'IPv6 Drills' };

function make(kind: Kind, d: Difficulty): Problem {
  if (kind === 'vlsm') return { kind, p: generateVlsmProblem(d) };
  if (kind === 'ipv6') return { kind, p: generateV6Problem(d) };
  return { kind, p: generateSubnetProblem(d) };
}

function Field({ value, onChange, onFocus, active, editable, label, placeholder, state }: { value: string; onChange: (t: string) => void; onFocus: () => void; active: boolean; editable: boolean; label: string; placeholder?: string; state?: boolean }) {
  const { colors } = useTheme();
  const border = state === undefined ? (active ? colors.accent : colors.border) : state ? colors.success : colors.danger;
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      onFocus={onFocus}
      editable={editable}
      // The keypad below does the typing; a connected keyboard still works.
      showSoftInputOnFocus={false}
      autoCapitalize="none"
      autoCorrect={false}
      spellCheck={false}
      placeholder={placeholder ?? 'Your answer'}
      placeholderTextColor={colors.textTertiary}
      accessibilityLabel={label}
      style={[type.mono, { fontSize: 20, lineHeight: 26, borderWidth: 3, borderColor: border, borderRadius: radius.md, paddingHorizontal: space.sm, minHeight: 54, color: colors.text, backgroundColor: colors.surface }]}
    />
  );
}

/** Time, best and run on one line. */
function Meter({ icon, color, value, label }: { icon: IconName; color: string; value: string | number; label: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <Icon name={icon} solid size={22} color={color} />
      <Txt variant="headline" weight="800" style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </Txt>
    </View>
  );
}

export default function SubnetTrainer() {
  const params = useLocalSearchParams<{ kind?: Kind; difficulty?: Difficulty; daily?: string }>();
  const isDaily = params.daily === '1';
  const kind: Kind = params.kind ?? 'ipv4';
  const startDifficulty: Difficulty = params.difficulty ?? 'easy';
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [difficulty, setDifficulty] = useState<Difficulty>(startDifficulty);
  const [problem, setProblem] = useState<Problem>(() => make(kind, startDifficulty));
  const [inputs, setInputs] = useState<string[]>(() => (problem.kind === 'vlsm' ? problem.p.solution.map(() => '') : ['']));
  const [field, setField] = useState(0); // which box the keypad types into
  const { width } = useWindowDimensions();
  const big = Math.min(38, (width - GUTTER * 2) / 9.6); // the longest address still fits with its prefix
  const scroll = useRef<ScrollViewInstance>(null);
  const listY = useRef(0);
  const rowY = useRef<number[]>([]);
  // The system keyboard isn't used, so bring the next box into view ourselves.
  const goTo = (i: number) => {
    setField(i);
    scroll.current?.scrollTo({ y: listY.current + (rowY.current[i] ?? 0) - space.md, animated: true });
  };
  const [bits, setBits] = useState(false);
  const [result, setResult] = useState<boolean[] | null>(null);
  const setInput = (i: number, t: string) => setInputs((prev) => prev.map((v, j) => (j === i ? t : v)));
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState<Record<string, number>>({});
  const [streak, setStreak] = useState(0);
  const started = useRef(0);
  // Opened from Home's daily challenges: show the sprint's progress and an easy way out.
  const [sprint, setSprint] = useState<{ progress: number; target: number } | null>(null);
  const sprintStatus = useCallback(async () => {
    if (!isDaily) return null;
    const c = (await getDailyStatus(db)).challenges.find((x) => x.id === 'subnet');
    return c ? { progress: Math.min(c.progress, c.target), target: c.target } : null;
  }, [db, isDaily]);

  const fresh = useCallback(
    (d: Difficulty) => {
      const p = make(kind, d);
      setProblem(p);
      setInputs(p.kind === 'vlsm' ? p.p.solution.map(() => '') : ['']);
      setField(0);
      setBits(false);
      setResult(null);
      started.current = Date.now();
      setElapsed(0);
    },
    [kind],
  );

  useEffect(() => {
    started.current = Date.now();
    getBestTimes(db).then(setBest);
    sprintStatus().then(setSprint);
  }, [db, sprintStatus]);

  // Live timer while a problem is open.
  useEffect(() => {
    if (result) return;
    const t = setInterval(() => setElapsed(Date.now() - started.current), 250);
    return () => clearInterval(t);
  }, [result, problem]);

  const check = async () => {
    const time = Date.now() - started.current;
    let marks: boolean[];
    if (problem.kind === 'ipv4') marks = [checkSubnetAnswer(problem.p, inputs[0])];
    else if (problem.kind === 'ipv6') marks = [checkV6Answer(problem.p, inputs[0])];
    else marks = problem.p.solution.map((s, i) => inputs[i].replace(/\s/g, '') === `${s.network}/${s.prefix}`);
    const ok = marks.every(Boolean);
    setResult(marks);
    setElapsed(time);
    setStreak(ok ? streak + 1 : 0);
    if (ok) haptics.success();
    else haptics.error();
    await recordSubnetRun(db, { kind, difficulty, correct: ok, timeMs: time }, ok ? XP.subnetCorrect * (kind === 'vlsm' ? 2 : 1) : 0);
    setBest(await getBestTimes(db));
    setSprint(await sprintStatus());
  };

  const bestTime = best[`${kind}:${difficulty}`];
  const allRight = result?.every(Boolean);

  return (
    <Screen
      keyboard
      scrollRef={scroll}
      footer={
        result ? (
          <Button title="Next problem" iconRight="arrowRight" onPress={() => fresh(difficulty)} />
        ) : (
          <View style={{ gap: space.xs }}>
            <Keypad kind={kind === 'ipv6' ? 'ipv6' : kind === 'vlsm' ? 'cidr' : 'ipv4'} value={inputs[field] ?? ''} onChange={(v) => setInput(field, v)} />
            {kind === 'vlsm' && field < inputs.length - 1 ? (
              <Button title="Next subnet" iconRight="arrowRight" disabled={!inputs[field]?.trim()} onPress={() => goTo(field + 1)} />
            ) : (
              <Button title="Check" onPress={check} disabled={inputs.some((v) => !v.trim())} haptic="none" />
            )}
          </View>
        )
      }
    >
      <Stack.Screen options={{ title: isDaily ? 'Daily Subnet Sprint' : TITLES[kind] }} />
      {sprint && (
        <Card style={{ gap: space.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Icon name={sprint.progress >= sprint.target ? 'checkCircle' : 'flag'} solid={sprint.progress >= sprint.target} color={sprint.progress >= sprint.target ? colors.success : colors.accent} />
            <Txt variant="headline" style={{ flex: 1 }}>
              {sprint.progress >= sprint.target ? 'Sprint done!' : 'Daily sprint'}
            </Txt>
            <Txt variant="subhead" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
              {sprint.progress} of {sprint.target}
            </Txt>
          </View>
          <ProgressBar value={sprint.progress / sprint.target} color={sprint.progress >= sprint.target ? colors.success : colors.accent} />
          <Txt variant="footnote" tone="secondary">
            {sprint.progress >= sprint.target
              ? 'You can keep practicing, or head back. Nice work.'
              : 'Solve them at your own pace. You can leave any time and pick up where you left off.'}
          </Txt>
          <Button size="md" kind={sprint.progress >= sprint.target ? 'primary' : 'secondary'} title={sprint.progress >= sprint.target ? 'Back to Home' : 'Done for now'} onPress={goBack} />
        </Card>
      )}
      <Segmented
        label="Difficulty"
        value={difficulty}
        onChange={(d) => {
          setDifficulty(d);
          fresh(d);
        }}
        options={[
          { value: 'easy', label: 'Easy' },
          { value: 'medium', label: 'Medium' },
          { value: 'hard', label: 'Hard' },
        ]}
      />
      <View style={{ flexDirection: 'row' }}>
        <Meter icon="clock" color={colors.topics[0]} label="Time" value={formatDuration(elapsed)} />
        <Meter icon="trophy" color={colors.topics[3]} label="Best" value={bestTime ? formatDuration(bestTime) : 'None yet'} />
        <Meter icon="fire" color={streak ? colors.streak : colors.textTertiary} label="In a row" value={streak} />
      </View>

      {problem.kind === 'vlsm' ? (
        <View onLayout={(e) => { listY.current = e.nativeEvent.layout.y; }} style={{ gap: space.sm }}>
          <Txt variant="title2" accessibilityRole="header">
            Split {problem.p.base}/{problem.p.basePrefix} with VLSM
          </Txt>
          <Txt variant="footnote" tone="secondary">
            Largest subnet first, starting at the beginning of the range. Enter each as network/prefix.
          </Txt>
          {problem.p.solution.map((s, i) => (
            <View key={s.name} onLayout={(e) => { rowY.current[i] = e.nativeEvent.layout.y; }} style={{ gap: 6 }}>
              <Txt variant="headline">
                {s.name}, {s.hosts} hosts
              </Txt>
              <Field
                value={inputs[i]}
                onChange={(t) => setInput(i, t)}
                onFocus={() => setField(i)}
                active={field === i}
                editable={!result}
                label={`${s.name} subnet`}
                placeholder="e.g. 192.168.1.0/26"
                state={result ? result[i] : undefined}
              />
              {result && !result[i] && (
                <Txt variant="footnote" tone="danger" weight="600">
                  Answer: {s.network}/{s.prefix}
                </Txt>
              )}
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: space.sm }}>
          {problem.kind === 'ipv4' ? (
            <View accessible accessibilityRole="header" accessibilityLabel={problem.p.prompt}>
              <Txt variant="headline" tone="secondary">
                Find the {ASK_LABELS[problem.p.ask]}
              </Txt>
              <Txt variant="largeTitle" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: big, lineHeight: big * 1.25 }}>
                {problem.p.ip}
                <Txt variant="largeTitle" color={colors.topicsInk[0]} style={{ fontSize: big, lineHeight: big * 1.25 }}>
                  /{problem.p.prefix}
                </Txt>
              </Txt>
            </View>
          ) : (
            <Txt variant="title3" selectable accessibilityRole="header">
              {problem.p.prompt}
            </Txt>
          )}
          <Field value={inputs[0]} onChange={(t) => setInput(0, t)} onFocus={() => setField(0)} active editable={!result} label="Answer" state={result ? result[0] : undefined} />
          {problem.kind === 'ipv4' && !result && (bits ? <BitBoard ip={problem.p.ip} prefix={problem.p.prefix} /> : <Button size="md" kind="secondary" icon="bulb" title="Show me the bits" onPress={() => setBits(true)} />)}
        </View>
      )}

      {result && (
        <Animated.View
          entering={FadeInDown}
          accessibilityLiveRegion="polite"
          style={{ backgroundColor: allRight ? colors.successSoft : colors.dangerSoft, borderRadius: radius.lg, padding: space.md, gap: space.sm }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Mascot size={52} mood={allRight ? 'cheer' : 'oops'} />
            <Txt variant="title2" tone={allRight ? 'success' : 'danger'} style={{ flex: 1 }}>
              {allRight ? `Correct in ${formatDuration(elapsed)}` : 'Here’s how to solve it'}
            </Txt>
          </View>
          {problem.kind !== 'vlsm' && !allRight && (
            <Txt variant="headline" selectable>
              Answer: {problem.p.answer}
            </Txt>
          )}
          {problem.kind === 'ipv4' && <BlockRuler ip={problem.p.ip} prefix={problem.p.prefix} />}
          {problem.kind === 'vlsm' && <VlsmBar problem={problem.p} />}
          {!allRight &&
            problem.p.steps.map((s, i) => (
              <Txt key={i} variant="callout">
                {i + 1}. {s}
              </Txt>
            ))}
        </Animated.View>
      )}
    </Screen>
  );
}
