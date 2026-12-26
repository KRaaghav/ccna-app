// The streak flame: three layers that flicker at different speeds, plus rising
// sparks, side flames and a glow that build up with the streak (see lib/flame).
// Built from transforms only, so it runs on the UI thread.

import React, { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { FLAME_STAGES, flameStage } from '../lib/flame';
import { useTheme } from '../theme';

const OUTER = 'M50 4C56 24 84 38 86 72C88 98 70 116 50 116C30 116 12 98 14 72C15 56 26 48 30 34C36 40 38 46 38 52C46 42 50 24 50 4Z';
const MIDDLE = 'M52 36C56 50 74 58 74 82C74 101 63 113 50 113C37 113 26 101 26 83C26 72 34 66 37 56C41 60 43 64 43 68C49 60 52 50 52 36Z';
const INNER = 'M50 68C53 77 63 82 63 95C63 106 57 112 50 112C43 112 37 106 37 96C37 87 47 81 50 68Z';

function Layer({ d, fill, size, period, sway, stretch, still }: { d: string; fill: string; size: number; period: number; sway: number; stretch: number; still: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (still) {
      cancelAnimation(t);
      t.set(0);
    } else t.set(withRepeat(withTiming(1, { duration: period, easing: Easing.linear }), -1));
    return () => cancelAnimation(t);
  }, [period, still, t]);
  const style = useAnimatedStyle(() => {
    // Two sine waves at whole-number multiples, so the loop has no seam.
    const a = t.get() * Math.PI * 2;
    const lift = Math.sin(a) * 0.65 + Math.sin(a * 3 + 1) * 0.35 - Math.sin(1) * 0.35;
    return {
      transform: [{ skewX: `${Math.sin(a * 2) * sway}deg` }, { scaleY: 1 + lift * stretch }, { scaleX: 1 - lift * stretch * 0.5 }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size * 1.2, transformOrigin: '50% 96%' }, style]}>
      <Svg width={size} height={size * 1.2} viewBox="0 0 100 120">
        <Path d={d} fill={fill} />
      </Svg>
    </Animated.View>
  );
}

function Spark({ size, x, delay, color }: { size: number; x: number; delay: number; color: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1)));
    return () => cancelAnimation(t);
  }, [delay, t]);
  const d = Math.max(3, size * 0.06);
  const style = useAnimatedStyle(() => {
    const v = t.get();
    return {
      opacity: v === 0 ? 0 : 1 - v,
      transform: [{ translateY: -v * size * 0.75 }, { translateX: Math.sin(v * 6 + x * 9) * size * 0.06 }, { scale: 1 - v * 0.6 }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: size * x, top: size * 0.5, width: d, height: d, borderRadius: d, backgroundColor: color }, style]} />;
}

interface FlameProps {
  size?: number;
  /** Sets how big and strong the fire is. Without it, the fire is full size. */
  streak?: number;
  /** Lower and slower, while it waits for today's study. */
  resting?: boolean;
  /** False only in the intro, before it's first lit. */
  lit?: boolean;
  sparks?: boolean;
  face?: boolean;
  /** No movement, for rows of small flames. */
  still?: boolean;
}

export function Flame({ size = 64, streak, resting = false, lit = true, sparks = false, face = false, still: frozen = false }: FlameProps) {
  const { colors } = useTheme();
  const glowId = useId();
  const still = !!useReducedMotion() || !lit || frozen;
  const stage = streak === undefined ? FLAME_STAGES[3] : flameStage(streak);
  const [a, b, c] = lit ? stage.colors : [colors.border, colors.surfaceMuted, colors.surface];
  const scale = (streak === undefined ? 1 : stage.scale) * (resting ? 0.86 : 1);
  const slow = resting ? 1.5 : 1;
  const side = streak === undefined ? 0 : stage.sides;
  const sparkCount = sparks && !still && !resting ? (streak === undefined ? 4 : stage.sparks) : 0;
  const tongue = (left: number, tilt: string, period: number) => (
    <View style={{ position: 'absolute', left, bottom: 0, width: size * side, height: size * side * 1.2, transform: [{ rotate: tilt }], transformOrigin: '50% 100%' }}>
      <Layer d={OUTER} fill={a} size={size * side} period={period} sway={5} stretch={0.1} still={still} />
      <Layer d={MIDDLE} fill={b} size={size * side} period={period * 0.7} sway={6} stretch={0.13} still={still} />
    </View>
  );
  return (
    <View style={{ width: size, height: size * 1.2 }} pointerEvents="none">
      {lit && streak !== undefined && !frozen && (
        <Svg width={size * 2} height={size * 2} viewBox="0 0 100 100" style={{ position: 'absolute', left: -size / 2, bottom: -size * 0.55 }}>
          <Defs>
            <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={b} stopOpacity={0.75 * stage.glow} />
              <Stop offset="1" stopColor={b} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={50} cy={50} r={50 * (0.55 + 0.45 * scale)} fill={`url(#${glowId})`} />
        </Svg>
      )}
      <View style={{ width: size, height: size * 1.2, transform: [{ scale }], transformOrigin: '50% 100%' }}>
        {Array.from({ length: sparkCount }, (_, i) => (
          <Spark key={i} size={size} x={0.12 + ((i * 0.29) % 0.76)} delay={(i * 370) % 1500} color={i % 2 ? c : b} />
        ))}
        {side > 0 && tongue(-size * 0.12, '-10deg', 1310 * slow)}
        {side > 0 && tongue(size * (1.12 - side), '10deg', 1570 * slow)}
        <Layer d={OUTER} fill={a} size={size} period={1900 * slow} sway={2.6} stretch={0.05} still={still} />
        <Layer d={MIDDLE} fill={b} size={size} period={1430 * slow} sway={3.6} stretch={0.08} still={still} />
        <Layer d={INNER} fill={c} size={size} period={1010 * slow} sway={4.6} stretch={0.12} still={still} />
        {face && (
          <Svg width={size} height={size * 1.2} viewBox="0 0 100 120" style={{ position: 'absolute' }}>
            <Circle cx={41} cy={88} r={4} fill="#14213A" />
            <Circle cx={59} cy={88} r={4} fill="#14213A" />
            <Path d="M44 97q6 6 12 0" stroke="#14213A" strokeWidth={3} fill="none" strokeLinecap="round" />
          </Svg>
        )}
      </View>
    </View>
  );
}

/** Streak freeze: a small block of ice. */
export function IceCube({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 2l9 5v10l-9 5-9-5V7z" fill="#5CC3F5" />
      <Path d="M12 2l9 5-9 5-9-5z" fill="#C8EEFF" />
      <Path d="M12 12l9-5v10l-9 5z" fill="#2F9DDB" />
      <Path d="M5.5 10.5v4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}
