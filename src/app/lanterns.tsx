// Lantern Sky: a calm way to brush up on CCNA basics when you need to unwind.
// Lanterns float gently; tap a word, then the lantern that means the same
// thing, and the pair drifts up to become a star with a soft little fact.
// No timer, no score, no red X: a wrong pair just sways and waits for you.

import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NightScene, QUIET } from '../components/quiet/NightScene';
import { QuietSoundButton } from '../components/Sound';
import { LightStatusBar } from '../components/LightStatusBar';
import { MascotSays } from '../components/Mascot';
import { Button, IconButton, Txt } from '../components/ui';
import { ZEN_PAIRS, ZenPair } from '../data/zenPairs';
import { useHaptics } from '../hooks/useHaptics';
import { addQuiet, logActivity } from '../lib/db';
import { goBack } from '../lib/nav';
import { shuffle } from '../lib/random';
import { space } from '../theme';

const { night: NIGHT, mist: MIST, warm: WARM } = QUIET;
const LANTERN = '#2A3470';
const LANTERN_LIT = '#5B4A8A';

const PER_ROUND = 3;
const ROUNDS = 3;
const LANTERN_XP = 5;

const GENTLE = ['Not quite. Take your time.', 'No rush. Try another lantern.', 'Close. Breathe, and look again.', 'That’s okay. They’ll wait for you.'];

/** A floating lantern with its own slow bob. Sways softly when `nudge` changes. */
function Lantern({
  label,
  lit,
  warm,
  onPress,
  phase,
  nudge,
  gone,
}: {
  label: string;
  lit: boolean;
  warm?: boolean;
  onPress: () => void;
  phase: number;
  nudge: number;
  gone: boolean;
}) {
  const reduce = useReducedMotion();
  const bob = useSharedValue(0);
  const sway = useSharedValue(0);
  // Matched lanterns float up and fade, leaving their space so nothing jumps.
  const rise = useSharedValue(0);
  useEffect(() => {
    if (gone)
      rise.set(
        withTiming(1, {
          duration: reduce ? 300 : 1600,
          easing: Easing.out(Easing.quad),
        }),
      );
  }, [gone, rise, reduce]);
  useEffect(() => {
    if (reduce) return;
    bob.set(withDelay(phase, withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true)));
  }, [bob, phase, reduce]);
  useEffect(() => {
    if (!nudge || reduce) return;
    sway.set(withSequence(withTiming(-1, { duration: 260 }), withTiming(1, { duration: 420 }), withTiming(0, { duration: 320 })));
  }, [nudge, sway, reduce]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - rise.get(),
    transform: [{ translateY: (bob.get() - 0.5) * 10 - rise.get() * 60 }, { rotate: `${sway.get() * 4}deg` }],
  }));
  return (
    <Animated.View style={style} pointerEvents={gone ? 'none' : 'auto'} accessibilityElementsHidden={gone} importantForAccessibility={gone ? 'no-hide-descendants' : 'auto'}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: lit }}
        accessibilityLabel={label}
        style={{
          minHeight: 64,
          borderRadius: 22,
          paddingHorizontal: space.sm,
          paddingVertical: space.sm,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: lit ? LANTERN_LIT : LANTERN,
          borderWidth: 1.5,
          borderColor: lit ? WARM : 'rgba(232,236,255,0.18)',
          shadowColor: WARM,
          shadowOpacity: lit ? 0.6 : 0.15,
          shadowRadius: lit ? 18 : 8,
          shadowOffset: { width: 0, height: 0 },
        }}
      >
        <Txt variant={warm ? 'headline' : 'subhead'} color={MIST} center maxFontSizeMultiplier={1.6}>
          {label}
        </Txt>
      </Pressable>
    </Animated.View>
  );
}

/** A small twinkling star in the sky, one per pair you've matched. */
function Star({ x, y }: { x: number; y: number }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(1);
  useEffect(() => {
    if (!reduce)
      t.set(
        withRepeat(
          withTiming(0.45, {
            duration: 1800 + x * 20,
            easing: Easing.inOut(Easing.sin),
          }),
          -1,
          true,
        ),
      );
  }, [t, x, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: t.get() }));
  return (
    <Animated.View
      entering={ZoomIn.duration(900)}
      style={[
        {
          position: 'absolute',
          left: `${x}%`,
          top: y,
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: WARM,
        },
        style,
      ]}
    >
      <View
        style={{
          position: 'absolute',
          left: -5,
          top: -5,
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: WARM,
          opacity: 0.25,
        }}
      />
    </Animated.View>
  );
}

/** Slow breathing cue that keeps the pace soft. */
function BreathCue() {
  const [inhale, setInhale] = useState(true);
  useEffect(() => {
    const t = setInterval(() => setInhale((v) => !v), 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <Animated.View key={String(inhale)} entering={FadeIn.duration(1200)} exiting={FadeOut.duration(800)}>
      <Txt variant="footnote" color={MIST} center style={{ opacity: 0.9 }}>
        {inhale ? 'breathe in…' : 'breathe out…'}
      </Txt>
    </Animated.View>
  );
}

// Fixed star spots so the sky fills in evenly (percent across, pixels down).
const STAR_SPOTS = [
  [12, 18],
  [30, 44],
  [48, 12],
  [66, 38],
  [84, 20],
  [22, 70],
  [58, 66],
  [76, 80],
  [40, 88],
];

export default function Lanterns() {
  const db = useSQLiteContext();
  const haptics = useHaptics();
  // This sky's pairs, picked fresh for each sky.
  const [pairs, setPairs] = useState(() => shuffle(ZEN_PAIRS).slice(0, PER_ROUND * ROUNDS));
  const [round, setRound] = useState(0);
  const [matched, setMatched] = useState<string[]>([]);
  const [picked, setPicked] = useState<{
    side: 'term' | 'meaning';
    term: string;
  } | null>(null);
  const [whisper, setWhisper] = useState<string>('Tap a word, then the lantern that means the same thing.');
  const [nudge, setNudge] = useState<Record<string, number>>({});
  const [done, setDone] = useState(false);

  const roundPairs = useMemo(() => pairs.slice(round * PER_ROUND, round * PER_ROUND + PER_ROUND), [pairs, round]);
  // Meanings are shown in a different order from the words.
  const meanings = useMemo(() => shuffle(roundPairs), [roundPairs]);
  const stars = matched.length;

  const choose = (side: 'term' | 'meaning', p: ZenPair) => {
    if (matched.includes(p.term)) return;
    if (!picked || picked.side === side) {
      setPicked({ side, term: p.term });
      return;
    }
    if (picked.term === p.term) {
      haptics.right();
      const next = [...matched, p.term];
      setMatched(next);
      setPicked(null);
      setWhisper(`✦ ${p.whisper}`);
      const roundDone = roundPairs.every((r) => next.includes(r.term));
      if (roundDone) {
        // Let the last star settle before the next lanterns rise.
        setTimeout(() => {
          if (round + 1 >= ROUNDS) {
            setDone(true);
            logActivity(db, { xp: LANTERN_XP }).catch(() => {});
            addQuiet(db, 2).catch(() => {});
          } else setRound((r) => r + 1);
        }, 2600);
      }
    } else {
      // Wrong pair: a soft sway and a kind word, nothing else.
      setNudge((n) => ({
        ...n,
        [p.term]: (n[p.term] ?? 0) + 1,
        [picked.term]: (n[picked.term] ?? 0) + 1,
      }));
      setPicked(null);
      setWhisper(GENTLE[(stars + Object.keys(nudge).length) % GENTLE.length]);
    }
  };

  const again = () => {
    setPairs(shuffle(ZEN_PAIRS).slice(0, PER_ROUND * ROUNDS));
    setRound(0);
    setMatched([]);
    setPicked(null);
    setNudge({});
    setDone(false);
    setWhisper('A fresh sky. Take it slow.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: NIGHT }}>
      <Stack.Screen options={{ headerShown: false }} />
      <NightScene moon={false} dim={0.35} />
      <SafeAreaView style={{ flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <LightStatusBar />
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: space.sm,
          }}
        >
          <IconButton icon="close" label="Close Lantern Sky" color={MIST} onPress={goBack} />
          <Txt variant="headline" color={MIST} center style={{ flex: 1 }}>
            Lantern Sky
          </Txt>
          <QuietSoundButton color={MIST} />
        </View>

        {/* The sky: one star per matched pair. */}
        <View style={{ height: 110 }} accessible accessibilityLabel={`${stars} star${stars === 1 ? '' : 's'} in the sky`}>
          {matched.map((m, i) => (
            <Star key={m} x={STAR_SPOTS[i % STAR_SPOTS.length][0]} y={STAR_SPOTS[i % STAR_SPOTS.length][1]} />
          ))}
        </View>

        <View
          style={{
            minHeight: 72,
            paddingHorizontal: space.lg,
            justifyContent: 'center',
          }}
        >
          <Animated.View key={whisper} entering={FadeIn.duration(900)}>
            <Txt variant="callout" color={MIST} center style={{ opacity: 0.9, lineHeight: 24 }} accessibilityLiveRegion="polite">
              {whisper}
            </Txt>
          </Animated.View>
        </View>

        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            paddingHorizontal: space.md,
          }}
        >
          {done ? (
            <Animated.View entering={FadeInDown.duration(900)} style={{ gap: space.md }}>
              <MascotSays mood="calm" text={`You lit ${stars} stars. That’s ${stars} little things you know, learned slowly and softly. (+${LANTERN_XP} XP)`} />
            </Animated.View>
          ) : (
            <Animated.View key={`${pairs[0].term}-${round}`} entering={FadeIn.duration(1200)} style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ flex: 1, gap: space.lg }}>
                {roundPairs.map((p, i) => (
                  <Lantern
                    key={p.term}
                    label={p.term}
                    gone={matched.includes(p.term)}
                    warm
                    lit={picked?.side === 'term' && picked.term === p.term}
                    phase={i * 700}
                    nudge={nudge[p.term] ?? 0}
                    onPress={() => choose('term', p)}
                  />
                ))}
              </View>
              <View style={{ flex: 1.3, gap: space.lg }}>
                {meanings.map((p, i) => (
                  <Lantern
                    key={p.term}
                    gone={matched.includes(p.term)}
                    label={p.meaning}
                    lit={picked?.side === 'meaning' && picked.term === p.term}
                    phase={400 + i * 900}
                    nudge={nudge[p.term] ?? 0}
                    onPress={() => choose('meaning', p)}
                  />
                ))}
              </View>
            </Animated.View>
          )}
        </View>

        <View style={{ padding: space.md, gap: space.sm }}>
          {done ? (
            <>
              <Button title="Done" onPress={goBack} />
              <Button kind="tertiary" title="Another sky" onPress={again} />
            </>
          ) : (
            <>
              <BreathCue />
              <Txt variant="caption" color={MIST} center style={{ opacity: 0.85 }}>
                Sky {round + 1} of {ROUNDS}. No timer, no score
              </Txt>
            </>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}
