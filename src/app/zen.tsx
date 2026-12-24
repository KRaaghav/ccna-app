// Zen break: a calm mini-game for between study sessions.
// A breathing orb sets the pace; soft lights drift upward and can be gathered
// with a tap; tapping anywhere else sends out a ripple. No score to fail.

import { router, Stack } from 'expo-router';
import { goBack } from '../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { HostInstance, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LightStatusBar } from '../components/LightStatusBar';
import { MascotSays } from '../components/Mascot';
import { Button, IconButton, Segmented, Txt } from '../components/ui';
import { useHaptics } from '../hooks/useHaptics';
import { logActivity } from '../lib/db';
import { space } from '../theme';

// The zen space has its own soft night palette, in light or dark mode.
const NIGHT = '#0B1026';
const MIST = '#E8ECFF';
const GLOW = ['#9FB4FF', '#B9A4FF', '#8FE3D0', '#FFD8A8'];

type Pattern = 'box' | 'relax' | 'easy';
const PATTERNS: Record<Pattern, { label: string; steps: { name: string; secs: number; to: number }[] }> = {
  box: { label: 'Box', steps: [{ name: 'Breathe in', secs: 4, to: 1 }, { name: 'Hold', secs: 4, to: 1 }, { name: 'Breathe out', secs: 4, to: 0 }, { name: 'Hold', secs: 4, to: 0 }] },
  relax: { label: '4-7-8', steps: [{ name: 'Breathe in', secs: 4, to: 1 }, { name: 'Hold', secs: 7, to: 1 }, { name: 'Breathe out', secs: 8, to: 0 }] },
  easy: { label: 'Easy', steps: [{ name: 'Breathe in', secs: 4, to: 1 }, { name: 'Breathe out', secs: 6, to: 0 }] },
};

const ZEN_XP = 5;

/** The breathing orb: grows on the in-breath, shrinks on the out-breath. */
function Orb({ pattern, running }: { pattern: Pattern; running: boolean }) {
  const reduce = useReducedMotion();
  const haptics = useHaptics();
  const size = useSharedValue(0);
  const [step, setStep] = useState(0);
  const [left, setLeft] = useState(PATTERNS[pattern].steps[0].secs);

  useEffect(() => {
    if (!running) return;
    const steps = PATTERNS[pattern].steps;
    let i = 0;
    let remaining = steps[0].secs;
    const begin = (n: number) => {
      const s = steps[n];
      setStep(n);
      setLeft(s.secs);
      remaining = s.secs;
      if (!reduce) size.set(withTiming(s.to, { duration: s.secs * 1000, easing: Easing.inOut(Easing.sin) }));
      haptics.select();
    };
    begin(0);
    const t = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        i = (i + 1) % steps.length;
        begin(i);
      } else setLeft(remaining);
    }, 1000);
    return () => clearInterval(t);
  }, [pattern, running, reduce, size, haptics]);

  const orb = useAnimatedStyle(() => ({ transform: [{ scale: 0.55 + size.get() * 0.45 }], opacity: 0.55 + size.get() * 0.35 }));
  const name = PATTERNS[pattern].steps[step]?.name ?? '';
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: 240, height: 240 }} pointerEvents="none">
      <Animated.View style={[{ position: 'absolute', width: 240, height: 240, borderRadius: 120, backgroundColor: '#3B4A9C' }, orb]} />
      <Animated.View style={[{ position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: '#5B6BD6', opacity: 0.6 }, orb]} />
      <Txt variant="title2" color={MIST} center accessibilityLiveRegion="polite">
        {running ? name : 'Ready'}
      </Txt>
      {running && (
        <Txt variant="title3" color={MIST} style={{ opacity: 0.8, fontVariant: ['tabular-nums'] }}>
          {left}
        </Txt>
      )}
    </View>
  );
}

/** One drifting light. Tapping it gathers it; it then respawns at the bottom (new key). */
function Light({ x, height, duration, delay, color, onGather }: { x: number; height: number; duration: number; delay: number; color: string; onGather: () => void }) {
  const y = useSharedValue(0);
  const sway = useSharedValue(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      y.set(0.3 + Math.random() * 0.5);
      return;
    }
    y.set(withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1)));
    sway.set(withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [y, sway, duration, delay, reduce]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: height + 30 - y.get() * (height + 60) }, { translateX: (sway.get() - 0.5) * 24 }],
    opacity: Math.min(1, y.get() * 4, (1 - y.get()) * 4),
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x - 22, top: 0, width: 44, height: 44 }, style]}>
      <Pressable onPress={onGather} accessibilityRole="button" accessibilityLabel="Gather light" hitSlop={10} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: color, opacity: 0.25 }} />
        <View style={{ position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: color }} />
      </Pressable>
    </Animated.View>
  );
}

/** Expanding ring where you tapped. Removes itself when done. */
function Ripple({ x, y, color, onDone }: { x: number; y: number; color: string; onDone: () => void }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }));
    const t = setTimeout(onDone, 1450);
    return () => clearTimeout(t);
  }, [p, onDone]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 0.1 + p.get() }], opacity: 0.6 * (1 - p.get()) }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - 80, top: y - 80, width: 160, height: 160, borderRadius: 80, borderWidth: 2, borderColor: color }, style]} />;
}

interface LightSpec {
  key: number;
  x: number;
  duration: number;
  delay: number;
  color: string;
}

export default function Zen() {
  const db = useSQLiteContext();
  const haptics = useHaptics();
  const [pattern, setPattern] = useState<Pattern>('box');
  const [minutes, setMinutes] = useState(3);
  const [phase, setPhase] = useState<'setup' | 'running' | 'done'>('setup');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [gathered, setGathered] = useState(0);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [lights, setLights] = useState<LightSpec[]>([]);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; color: string }[]>([]);
  const nextKey = useRef(1);
  // Where the play area sits on screen, so taps can be placed exactly.
  const areaRef = useRef<HostInstance>(null);
  const areaOffset = useRef({ x: 0, y: 0 });

  const makeLight = (w: number, first = false): LightSpec => ({
    key: nextKey.current++,
    x: 30 + Math.random() * Math.max(1, w - 60),
    duration: 9000 + Math.random() * 7000,
    delay: first ? Math.random() * 6000 : 200,
    color: GLOW[Math.floor(Math.random() * GLOW.length)],
  });

  const start = () => {
    haptics.tap();
    setGathered(0);
    setSecondsLeft(minutes * 60);
    setLights(Array.from({ length: 9 }, () => makeLight(area.w, true)));
    setPhase('running');
  };

  // Session countdown.
  useEffect(() => {
    if (phase !== 'running') return;
    const end = Date.now() + secondsLeft * 1000;
    const t = setInterval(() => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        clearInterval(t);
        setPhase('done');
        haptics.success();
        logActivity(db, { xp: ZEN_XP }).catch(() => {});
      }
    }, 1000);
    return () => clearInterval(t);
    // Starts once per session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const gather = (key: number, x: number) => {
    haptics.select();
    setGathered((g) => g + 1);
    setRipples((r) => [...r, { id: key, x, y: area.h * 0.3, color: '#FFFFFF' }]);
    setLights((ls) => ls.map((l) => (l.key === key ? makeLight(area.w) : l)));
  };

  const onLayout = (e: LayoutChangeEvent) => {
    setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
    areaRef.current?.measureInWindow((x, y) => (areaOffset.current = { x, y }));
  };
  const mm = Math.floor(secondsLeft / 60);
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <View style={{ flex: 1, backgroundColor: NIGHT }}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={{ flex: 1 }}>
        <LightStatusBar />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm }}>
          <IconButton icon="close" label="Close zen break" color={MIST} onPress={goBack} />
          <Txt variant="headline" color={MIST} center style={{ flex: 1 }}>
            Zen break
          </Txt>
          <View style={{ width: 44 }} />
        </View>

        <Pressable
          ref={areaRef}
          style={{ flex: 1 }}
          onLayout={onLayout}
          accessible={false}
          onPress={(e) => {
            if (phase !== 'running') return;
            // pageX/pageY are screen positions; subtract the play area's offset.
            const x = e.nativeEvent.pageX - areaOffset.current.x;
            const y = e.nativeEvent.pageY - areaOffset.current.y;
            setRipples((r) => [...r, { id: nextKey.current++, x, y, color: GLOW[r.length % GLOW.length] }]);
          }}
        >
          {phase === 'running' && area.h > 0 &&
            lights.map((l) => <Light key={l.key} x={l.x} height={area.h} duration={l.duration} delay={l.delay} color={l.color} onGather={() => gather(l.key, l.x)} />)}
          {ripples.map((r) => (
            <Ripple key={r.id} x={r.x} y={r.y} color={r.color} onDone={() => setRipples((rs) => rs.filter((x) => x.id !== r.id))} />
          ))}
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="box-none">
            {phase === 'done' ? (
              <Animated.View entering={FadeIn.duration(600)} style={{ padding: space.lg, gap: space.md, width: '100%' }}>
                <MascotSays mood="calm" text={`Nice break. You breathed for ${minutes} minute${minutes === 1 ? '' : 's'} and gathered ${gathered} light${gathered === 1 ? '' : 's'}. Ready to study? (+${ZEN_XP} XP)`} />
              </Animated.View>
            ) : (
              <Orb pattern={pattern} running={phase === 'running'} />
            )}
          </View>
        </Pressable>

        <View style={{ padding: space.md, gap: space.sm }}>
          {phase === 'setup' && (
            <>
              <Txt variant="callout" color={MIST} center style={{ opacity: 0.85 }}>
                Follow the orb with your breath. Tap the drifting lights to gather them, or tap anywhere for a ripple.
              </Txt>
              <Segmented<Pattern>
                label="Breathing pattern"
                value={pattern}
                onChange={setPattern}
                options={(Object.keys(PATTERNS) as Pattern[]).map((p) => ({ value: p, label: PATTERNS[p].label }))}
              />
              <Segmented label="Length" value={minutes} onChange={setMinutes} options={[1, 3, 5].map((m) => ({ value: m, label: `${m} min` }))} />
              <Button title="Begin" icon="play" onPress={start} haptic="none" />
              <Button kind="tertiary" title="Or try Lantern Sky: calm CCNA matching" onPress={() => router.replace('/lanterns')} />
            </>
          )}
          {phase === 'running' && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Txt variant="subhead" color={MIST} style={{ opacity: 0.8 }} accessibilityLabel={`${gathered} lights gathered`}>
                ✦ {gathered}
              </Txt>
              <Txt variant="subhead" color={MIST} style={{ opacity: 0.8, fontVariant: ['tabular-nums'] }}>
                {mm}:{ss}
              </Txt>
              <Button size="md" full={false} kind="tertiary" title="End early" onPress={() => setPhase('done')} />
            </View>
          )}
          {phase === 'done' && (
            <View style={{ gap: space.xs }}>
              <Button title="Back to studying" onPress={goBack} />
              <Button kind="tertiary" title="Another round" onPress={() => setPhase('setup')} />
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}
