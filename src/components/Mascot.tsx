// Pip, Uplink's helper: a little round router with an antenna.
// Pure SVG (no image assets) so it's crisp at any size and follows the theme.

import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { useSettings } from '../hooks/useSettings';
import { BARE, Outfit, outfitFrom, PAINT } from '../lib/locker';
import { radius, useTheme } from '../theme';
import { COVERS_ANTENNA, PipGear } from './PipGear';
import { Txt } from './ui';

export type MascotMood = 'happy' | 'thinking' | 'cheer' | 'calm' | 'sleep' | 'oops';

export function Mascot({ size = 72, mood = 'happy', bob = true, wear }: { size?: number; mood?: MascotMood; bob?: boolean; /** Overrides what's equipped in the locker. */ wear?: Partial<Outfit> }) {
  const { settings } = useSettings();
  const { hat, extra, hand, paint } = wear ? { ...BARE, ...wear } : outfitFrom(settings);
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  // Cheering hops, everything else floats gently.
  useEffect(() => {
    if (reduce || !bob) {
      y.set(0);
      return;
    }
    y.set(
      mood === 'cheer'
        ? withRepeat(withSequence(withTiming(-size * 0.13, { duration: 230 }), withTiming(0, { duration: 210 }), withTiming(0, { duration: 420 })), -1)
        : withRepeat(withSequence(withTiming(-3, { duration: 1100 }), withTiming(0, { duration: 1100 })), -1),
    );
  }, [bob, mood, reduce, size, y]);
  // Blink every few seconds.
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (reduce || !bob) return;
    let timer: ReturnType<typeof setTimeout>;
    const loop = (closed: boolean) => {
      setBlink(closed);
      timer = setTimeout(() => loop(!closed), closed ? 130 : 2400 + Math.random() * 2600);
    };
    timer = setTimeout(() => loop(true), 1800);
    return () => clearTimeout(timer);
  }, [bob, reduce]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  const body = (paint && PAINT[paint]) || '#0077C8';
  const belly = '#FFFFFF';
  const ink = '#14213A';
  // Mouth and eyes change with mood.
  const eyes =
    mood === 'cheer' ? (
      <>
        <Path d="M33 52 q5 -6 10 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
        <Path d="M57 52 q5 -6 10 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
      </>
    ) : mood === 'calm' || mood === 'sleep' ? (
      <>
        <Path d="M33 52 q5 5 10 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
        <Path d="M57 52 q5 5 10 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
      </>
    ) : blink ? (
      <Path d="M33 52h11M57 52h11" stroke={ink} strokeWidth={3} strokeLinecap="round" />
    ) : (
      <>
        <Ellipse cx={38} cy={51} rx={5.5} ry={7} fill={ink} />
        <Ellipse cx={62} cy={51} rx={5.5} ry={7} fill={ink} />
        <Circle cx={40} cy={mood === 'thinking' ? 46 : 49} r={2} fill="#FFFFFF" />
        <Circle cx={64} cy={mood === 'thinking' ? 46 : 49} r={2} fill="#FFFFFF" />
      </>
    );
  const mouth =
    mood === 'sleep' ? (
      <Ellipse cx={50} cy={66} rx={3} ry={2.2} fill={ink} />
    ) : mood === 'thinking' ? (
      <Circle cx={50} cy={66} r={3} fill={ink} />
    ) : mood === 'oops' ? (
      <Path d="M43 67 q7 -6 14 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
    ) : mood === 'cheer' ? (
      <Path d="M41 62 q9 10 18 0 z" fill={ink} />
    ) : (
      <Path d="M43 63 q7 6 14 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
    );

  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {/* antenna with a little signal light */}
        {!(hat && COVERS_ANTENNA.includes(hat)) && (
          <>
            <Line x1={50} y1={22} x2={50} y2={10} stroke={body} strokeWidth={3.5} strokeLinecap="round" />
            {/* The ring keeps the light visible on yellow backgrounds. */}
            <Circle cx={50} cy={8} r={5} fill="#FFCC1F" stroke={body} strokeWidth={2} />
          </>
        )}
        {/* body */}
        <Rect x={16} y={22} width={68} height={62} rx={26} fill={body} />
        <Rect x={24} y={34} width={52} height={42} rx={20} fill={belly} />
        {/* cheeks */}
        <Circle cx={30} cy={62} r={4} fill="#F59BB5" opacity={0.7} />
        <Circle cx={70} cy={62} r={4} fill="#F59BB5" opacity={0.7} />
        {eyes}
        {mouth}
        {/* little feet / port lights */}
        <Rect x={32} y={84} width={10} height={6} rx={3} fill={body} />
        <Rect x={58} y={84} width={10} height={6} rx={3} fill={body} />
        {extra && <PipGear id={extra} />}
        {hat && <PipGear id={hat} />}
        {hand && <PipGear id={hand} />}
      </Svg>
    </Animated.View>
  );
}

/** Pip with a speech bubble. */
export function MascotSays({ text, mood = 'happy', size = 56 }: { text: string; mood?: MascotMood; size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      <Mascot size={size} mood={mood} />
      <View
        style={{
          flex: 1,
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          borderBottomLeftRadius: 4,
          padding: 12,
          borderWidth: 2,
          borderColor: colors.border,
        }}
      >
        <Txt variant="callout">{text}</Txt>
      </View>
    </View>
  );
}
