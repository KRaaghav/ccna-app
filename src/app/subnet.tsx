// Subnet trainer: IPv4, VLSM and IPv6 drills with a timer, best times and
// a step-by-step solution when you miss.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { Button, Card, Chip, FadeIn, formatDuration, Row, Screen, StatTile, Txt } from '../components/legacy';
import { useHaptics } from '../hooks/useHaptics';
import { useTheme } from '../hooks/useTheme';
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
import { radius, space } from '../lib/theme';

type Kind = 'ipv4' | 'vlsm' | 'ipv6';
type Problem = { kind: 'ipv4'; p: SubnetProblem } | { kind: 'vlsm'; p: VlsmProblem } | { kind: 'ipv6'; p: V6Problem };

const TITLES: Record<Kind, string> = { ipv4: 'IPv4 Subnetting', vlsm: 'VLSM', ipv6: 'IPv6 Drills' };

function make(kind: Kind, d: Difficulty): Problem {
  if (kind === 'vlsm') return { kind, p: generateVlsmProblem(d) };
  if (kind === 'ipv6') return { kind, p: generateV6Problem(d) };
  return { kind, p: generateSubnetProblem(d) };
}

function Input({
  value,
  onChange,
  editable,
  label,
  placeholder,
}: {
  value: string;
  onChange: (t: string) => void;
  editable: boolean;
  label: string;
  placeholder?: string;
}) {
  const { colors } = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      editable={editable}
      autoCapitalize="none"
      autoCorrect={false}
      keyboardType="numbers-and-punctuation"
      placeholder={placeholder ?? 'Your answer'}
      placeholderTextColor={colors.textMuted}
      accessibilityLabel={label}
      style={{
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: space.md,
        fontSize: 17,
        fontFamily: 'Menlo',
        color: colors.text,
        backgroundColor: colors.bg,
      }}
    />
  );
}

export default function SubnetTrainer() {
  const params = useLocalSearchParams<{ kind?: Kind }>();
  const kind: Kind = params.kind ?? 'ipv4';
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [problem, setProblem] = useState<Problem>(() => make(kind, 'easy'));
  const [inputs, setInputs] = useState<string[]>(['']);
  const [result, setResult] = useState<boolean[] | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState<Record<string, number>>({});
  const [streak, setStreak] = useState(0);
  const started = useRef(0);

  const fresh = useCallback(
    (d: Difficulty = difficulty) => {
      const p = make(kind, d);
      setProblem(p);
      setInputs(p.kind === 'vlsm' ? p.p.solution.map(() => '') : ['']);
      setResult(null);
      started.current = Date.now();
      setElapsed(0);
    },
    [kind, difficulty],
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

  const bestKey = `${kind}:${difficulty}`;
  const allRight = result?.every(Boolean);
  const steps = problem.p.steps;

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: TITLES[kind] }} />
      <Row>
        {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
          <Chip
            key={d}
            label={d[0].toUpperCase() + d.slice(1)}
            selected={difficulty === d}
            onPress={() => {
              setDifficulty(d);
              fresh(d);
            }}
          />
        ))}
      </Row>
      <Row>
        <StatTile label="Time" value={formatDuration(elapsed)} icon="⏱" />
        <StatTile label="Best" value={best[bestKey] ? formatDuration(best[bestKey]) : '—'} icon="🏆" />
        <StatTile label="In a row" value={streak} icon="🔥" />
      </Row>

      <Card>
        {problem.kind === 'vlsm' ? (
          <>
            <Txt variant="heading">
              Split {problem.p.base}/{problem.p.basePrefix} using VLSM
            </Txt>
            <Txt muted variant="caption">
              Assign the largest subnet first, starting at the beginning of the range. Enter each as network/prefix.
            </Txt>
            {problem.p.solution.map((s, i) => (
              <View key={s.name} style={{ gap: 4 }}>
                <Txt variant="label">
                  {s.name} — {s.hosts} hosts
                </Txt>
                <Input
                  value={inputs[i]}
                  onChange={(t) => setInputs((prev) => prev.map((v, j) => (j === i ? t : v)))}
                  editable={!result}
                  label={`${s.name} subnet`}
                  placeholder="e.g. 192.168.1.0/26"
                />
                {result && (
                  <Txt variant="caption" color={result[i] ? colors.success : colors.danger}>
                    {result[i] ? '✓ Correct' : `✗ ${s.network}/${s.prefix}`}
                  </Txt>
                )}
              </View>
            ))}
          </>
        ) : (
          <>
            <Txt variant="heading" selectable>
              {problem.p.prompt}
            </Txt>
            <Input value={inputs[0]} onChange={(t) => setInputs([t])} editable={!result} label="Answer" />
          </>
        )}
      </Card>

      {result && (
        <FadeIn>
          <Card style={{ borderWidth: 2, borderColor: allRight ? colors.success : colors.danger }} accessibilityLiveRegion="polite">
            <Txt variant="heading" color={allRight ? colors.success : colors.danger}>
              {allRight ? `Correct! ${formatDuration(elapsed)}` : 'Not quite — here’s how to solve it'}
            </Txt>
            {problem.kind !== 'vlsm' && !allRight && (
              <Txt variant="label" selectable>
                Answer: {problem.p.answer}
              </Txt>
            )}
            {!allRight &&
              steps.map((s, i) => (
                <Txt key={i} variant="caption">
                  {i + 1}. {s}
                </Txt>
              ))}
          </Card>
        </FadeIn>
      )}

      {result ? (
        <Button title="Next problem" onPress={() => fresh()} />
      ) : (
        <Button title="Check" onPress={check} disabled={inputs.some((v) => !v.trim())} />
      )}
    </Screen>
  );
}
