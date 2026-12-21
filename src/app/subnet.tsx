// Subnet trainer: IPv4, VLSM and IPv6 drills with a timer, best times and a
// step-by-step solution when you miss.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button, Card, formatDuration, Icon, Screen, Segmented, StatTile, Txt } from '../components/ui';
import { useHaptics } from '../hooks/useHaptics';
import { getBestTimes, recordSubnetRun } from '../lib/db';
import { XP } from '../lib/scoring';
import {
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
import { radius, space, type, useTheme } from '../theme';

type Kind = 'ipv4' | 'vlsm' | 'ipv6';
type Problem = { kind: 'ipv4'; p: SubnetProblem } | { kind: 'vlsm'; p: VlsmProblem } | { kind: 'ipv6'; p: V6Problem };

const TITLES: Record<Kind, string> = { ipv4: 'IPv4 Subnetting', vlsm: 'VLSM', ipv6: 'IPv6 Drills' };

function make(kind: Kind, d: Difficulty): Problem {
  if (kind === 'vlsm') return { kind, p: generateVlsmProblem(d) };
  if (kind === 'ipv6') return { kind, p: generateV6Problem(d) };
  return { kind, p: generateSubnetProblem(d) };
}

function Field({ value, onChange, editable, label, placeholder, state }: { value: string; onChange: (t: string) => void; editable: boolean; label: string; placeholder?: string; state?: boolean }) {
  const { colors } = useTheme();
  const border = state === undefined ? colors.border : state ? colors.success : colors.danger;
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      editable={editable}
      autoCapitalize="none"
      autoCorrect={false}
      spellCheck={false}
      keyboardType="numbers-and-punctuation"
      placeholder={placeholder ?? 'Your answer'}
      placeholderTextColor={colors.textTertiary}
      accessibilityLabel={label}
      style={[type.mono, { fontSize: 17, borderWidth: 1.5, borderColor: border, borderRadius: radius.md, padding: space.sm, minHeight: 48, color: colors.text, backgroundColor: colors.background }]}
    />
  );
}

export default function SubnetTrainer() {
  const params = useLocalSearchParams<{ kind?: Kind; difficulty?: Difficulty }>();
  const kind: Kind = params.kind ?? 'ipv4';
  const startDifficulty: Difficulty = params.difficulty ?? 'easy';
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [difficulty, setDifficulty] = useState<Difficulty>(startDifficulty);
  const [problem, setProblem] = useState<Problem>(() => make(kind, startDifficulty));
  const [inputs, setInputs] = useState<string[]>(() => (problem.kind === 'vlsm' ? problem.p.solution.map(() => '') : ['']));
  const [result, setResult] = useState<boolean[] | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState<Record<string, number>>({});
  const [streak, setStreak] = useState(0);
  const started = useRef(0);

  const fresh = useCallback(
    (d: Difficulty) => {
      const p = make(kind, d);
      setProblem(p);
      setInputs(p.kind === 'vlsm' ? p.p.solution.map(() => '') : ['']);
      setResult(null);
      started.current = Date.now();
      setElapsed(0);
    },
    [kind],
  );

  useEffect(() => {
    started.current = Date.now();
    getBestTimes(db).then(setBest);
  }, [db]);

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
  };

  const bestTime = best[`${kind}:${difficulty}`];
  const allRight = result?.every(Boolean);

  return (
    <Screen
      keyboard
      footer={result ? <Button title="Next problem" iconRight="arrowRight" onPress={() => fresh(difficulty)} /> : <Button title="Check" onPress={check} disabled={inputs.some((v) => !v.trim())} haptic="none" />}
    >
      <Stack.Screen options={{ title: TITLES[kind] }} />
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
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <StatTile label="Time" value={formatDuration(elapsed)} icon="clock" />
        <StatTile label="Best" value={bestTime ? formatDuration(bestTime) : '—'} icon="trophy" color={colors.warning} />
        <StatTile label="In a row" value={streak} icon="fire" color={colors.streak} />
      </View>

      <Card style={{ gap: space.sm }}>
        {problem.kind === 'vlsm' ? (
          <>
            <Txt variant="title3" accessibilityRole="header">
              Split {problem.p.base}/{problem.p.basePrefix} with VLSM
            </Txt>
            <Txt variant="footnote" tone="secondary">
              Largest subnet first, starting at the beginning of the range. Enter each as network/prefix.
            </Txt>
            {problem.p.solution.map((s, i) => (
              <View key={s.name} style={{ gap: 6 }}>
                <Txt variant="subhead" weight="600">
                  {s.name} · {s.hosts} hosts
                </Txt>
                <Field
                  value={inputs[i]}
                  onChange={(t) => setInputs((prev) => prev.map((v, j) => (j === i ? t : v)))}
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
          </>
        ) : (
          <>
            <Txt variant="title3" selectable accessibilityRole="header">
              {problem.p.prompt}
            </Txt>
            <Field value={inputs[0]} onChange={(t) => setInputs([t])} editable={!result} label="Answer" state={result ? result[0] : undefined} />
          </>
        )}
      </Card>

      {result && (
        <Animated.View
          entering={FadeInDown}
          accessibilityLiveRegion="polite"
          style={{ backgroundColor: allRight ? colors.successSoft : colors.dangerSoft, borderRadius: radius.lg, padding: space.md, gap: space.xs }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Icon name={allRight ? 'checkCircle' : 'xCircle'} solid color={allRight ? colors.success : colors.danger} />
            <Txt variant="title3" tone={allRight ? 'success' : 'danger'}>
              {allRight ? `Correct in ${formatDuration(elapsed)}` : 'Here’s how to solve it'}
            </Txt>
          </View>
          {problem.kind !== 'vlsm' && !allRight && (
            <Txt variant="headline" selectable>
              Answer: {problem.p.answer}
            </Txt>
          )}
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
