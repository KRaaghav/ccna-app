// Port Rush: 60 seconds of plugging services into the right port.

import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Confetti } from '../components/Confetti';
import { Jack } from '../components/Jack';
import { LightStatusBar } from '../components/LightStatusBar';
import { Mascot } from '../components/Mascot';
import { Rack, Unit } from '../components/Rack';
import { Button, CountUp, IconButton, Txt } from '../components/ui';
import { PORTS } from '../data/reference';
import { useHaptics } from '../hooks/useHaptics';
import { getRushBest, saveRush } from '../lib/db';
import { goBack } from '../lib/nav';
import { multiplier, nextRound, RUSH_PENALTY, RUSH_SECONDS, rushPoints, RushRound, rushXp } from '../lib/portRush';
import { GUTTER, space, useTheme } from '../theme';

type Phase = 'ready' | 'playing' | 'over';

export default function PortRush() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('ready');
  const [best, setBest] = useState(0);
  const [record, setRecord] = useState(false);
  const [round, setRound] = useState<RushRound>(() => nextRound(null));
  const [picked, setPicked] = useState<string | null>(null);
  const [left, setLeft] = useState(RUSH_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [right, setRight] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const deadline = useRef(0);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shake = useSharedValue(0);
  const shaking = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));

  useEffect(() => {
    getRushBest(db).then(setBest);
    return () => {
      if (settle.current) clearTimeout(settle.current);
    };
  }, [db]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const t = setInterval(() => {
      const s = Math.max(0, (deadline.current - Date.now()) / 1000);
      setLeft(s);
      if (s <= 0) setPhase('over');
    }, 100);
    return () => clearInterval(t);
  }, [phase]);

  // Save once, when the clock runs out.
  const saved = useRef(false);
  useEffect(() => {
    if (phase !== 'over' || saved.current) return;
    saved.current = true;
    if (settle.current) clearTimeout(settle.current);
    saveRush(db, score, rushXp(right)).then((isBest) => {
      setRecord(isBest);
      if (isBest) {
        setBest(score);
        haptics.success();
      } else haptics.warn();
    });
  }, [phase, db, score, right, haptics]);

  const start = () => {
    saved.current = false;
    deadline.current = Date.now() + RUSH_SECONDS * 1000;
    setRound(nextRound(null));
    setPicked(null);
    setLeft(RUSH_SECONDS);
    setScore(0);
    setCombo(0);
    setRight(0);
    setMissed([]);
    setRecord(false);
    setPhase('playing');
  };

  const plug = (port: string) => {
    if (picked || phase !== 'playing') return;
    setPicked(port);
    const ok = port === round.service.port;
    if (ok) {
      const c = combo + 1;
      setCombo(c);
      setRight(right + 1);
      setScore(score + rushPoints(c));
      haptics.play(c % 4 === 0 ? 'success' : 'medium');
    } else {
      setCombo(0);
      setMissed((m) => (m.includes(round.service.name) ? m : [...m, round.service.name]));
      deadline.current -= RUSH_PENALTY * 1000;
      haptics.error();
      if (!reduce) shake.set(withSequence(withTiming(-9, { duration: 45 }), withTiming(9, { duration: 70 }), withTiming(-6, { duration: 60 }), withTiming(0, { duration: 50 })));
    }
    const after = ok ? missed : [...missed, round.service.name];
    // A wrong answer stays up longer, so you can see where it belonged.
    settle.current = setTimeout(
      () => {
        setRound(nextRound(round.service.name, after));
        setPicked(null);
      },
      ok ? 260 : 950,
    );
  };

  const x = multiplier(combo);
  const low = left <= 10;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.rack }}>
      <LightStatusBar />
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.xs, paddingRight: GUTTER, paddingTop: space.xs, gap: space.xs }}>
        <IconButton icon="close" solid label="Leave Port Rush" color={colors.onRack} onPress={goBack} />
        <Txt variant="title2" color={colors.onRack} style={{ flex: 1 }} accessibilityRole="header">
          Port Rush
        </Txt>
        <Txt variant="headline" color={colors.onRack} style={{ fontVariant: ['tabular-nums'] }}>
          {best ? `Best ${best}` : ''}
        </Txt>
      </View>

      {phase === 'playing' ? (
        <View style={{ flex: 1, padding: GUTTER, gap: space.lg }}>
          <View style={{ gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
              <Txt variant="largeTitle" color={colors.onRack} accessibilityLabel={`Score ${score}`} style={{ flex: 1, fontSize: 52, lineHeight: 58, fontVariant: ['tabular-nums'] }} maxFontSizeMultiplier={1.2}>
                {score}
              </Txt>
              {x > 1 && (
                <Animated.View key={x} entering={ZoomIn.springify().damping(9)} style={{ backgroundColor: colors.cta, borderRadius: 10, paddingHorizontal: space.sm, paddingVertical: 4, marginBottom: 8, marginRight: space.sm }}>
                  <Txt variant="title2" color={colors.onCta}>
                    {x}x
                  </Txt>
                </Animated.View>
              )}
              <Txt variant="title1" color={low ? '#FFB3BC' : colors.onRack} accessibilityLabel={`${Math.ceil(left)} seconds left`} style={{ marginBottom: 6, fontVariant: ['tabular-nums'] }} maxFontSizeMultiplier={1.2}>
                {Math.ceil(left)}s
              </Txt>
            </View>
            <View style={{ height: 14, borderRadius: 7, backgroundColor: colors.rackRail, overflow: 'hidden' }}>
              <View style={{ height: 14, borderRadius: 7, width: `${(left / RUSH_SECONDS) * 100}%`, backgroundColor: low ? '#FF4D67' : colors.cta }} />
            </View>
          </View>

          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View key={round.service.name + right + missed.length} entering={FadeInDown.duration(160)} accessibilityLiveRegion="assertive" style={{ alignItems: 'center' }}>
              <View style={{ width: 14, height: 34, backgroundColor: '#2C67C4' }} />
              <View style={{ backgroundColor: '#1F5FBF', borderRadius: 12, borderBottomWidth: 6, borderBottomColor: '#17488F', paddingHorizontal: space.xl, paddingVertical: space.md, minWidth: 220 }}>
                <Txt variant="title1" color="#FFFFFF" center maxFontSizeMultiplier={1.2}>
                  {round.service.name}
                </Txt>
                <Txt variant="subhead" color="#DCE9FF" center>
                  {picked && picked !== round.service.port ? `Port ${round.service.port}, lost ${RUSH_PENALTY} seconds` : round.service.transport}
                </Txt>
              </View>
            </Animated.View>
          </View>

          <Animated.View style={shaking}>
            <Rack>
              <Unit>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingVertical: space.sm }}>
                  {round.options.map((o) => (
                    <Jack
                      key={o}
                      label={o}
                      disabled={!!picked}
                      plug={picked === o}
                      mark={!picked ? undefined : o === round.service.port ? 'right' : o === picked ? 'wrong' : undefined}
                      onPress={() => plug(o)}
                    />
                  ))}
                </View>
              </Unit>
            </Rack>
          </Animated.View>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ flexGrow: 1, padding: GUTTER, gap: space.md, alignItems: 'center', justifyContent: 'center' }}>
            <Mascot size={150} mood={phase === 'ready' ? 'happy' : 'cheer'} />
            {phase === 'ready' ? (
              <>
                <Txt variant="largeTitle" color={colors.onRack} center>
                  60 seconds. Plug it in.
                </Txt>
                <Txt variant="body" color={colors.onRack} center>
                  Tap the port each service uses. Four in a row starts a multiplier, and a wrong port costs {RUSH_PENALTY} seconds.
                </Txt>
              </>
            ) : (
              <>
                <Txt variant="title1" color={colors.onRack} center accessibilityRole="header">
                  {record ? 'New best score!' : 'Time!'}
                </Txt>
                <CountUp to={score} variant="largeTitle" color={colors.cta} style={{ fontSize: 80, lineHeight: 88 }} maxFontSizeMultiplier={1.1} />
                <Txt variant="headline" color={colors.onRack} center>
                  {right} plugged in, +{rushXp(right)} XP
                </Txt>
                {missed.length > 0 && (
                  <View style={{ alignSelf: 'stretch', marginTop: space.sm }}>
                    <Rack>
                      {missed.slice(0, 5).map((name) => {
                        const p = PORTS.find((q) => q.name === name)!;
                        return (
                          <Unit key={name}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.xs }}>
                              <View style={{ flex: 1 }}>
                                <Txt variant="headline" color={colors.plateInk}>
                                  {p.name}
                                </Txt>
                                <Txt variant="footnote" color={colors.plateMuted}>
                                  {p.use}
                                </Txt>
                              </View>
                              <Txt variant="title3" color={colors.plateInk}>
                                {p.port}
                              </Txt>
                            </View>
                          </Unit>
                        );
                      })}
                    </Rack>
                  </View>
                )}
              </>
            )}
          </ScrollView>
          <View style={{ padding: GUTTER, paddingTop: space.xs, gap: space.xs }}>
            <Button title={phase === 'ready' ? 'Start the clock' : 'Play again'} onPress={start} />
            {phase === 'over' && <Button kind="secondary" title="Done" onPress={goBack} />}
          </View>
        </>
      )}
      {record && phase === 'over' && <Confetti count={50} />}
    </SafeAreaView>
  );
}
