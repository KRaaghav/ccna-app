// A one-shot burst of confetti in the six line colors. Skipped with Reduce Motion.

import React, { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useTheme } from '../theme';

interface Bit {
  x: number;
  drift: number;
  delay: number;
  spin: number;
  w: number;
  h: number;
  color: string;
  duration: number;
}

function Piece({ bit, width, height }: { bit: Bit; width: number; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(bit.delay, withTiming(1, { duration: bit.duration, easing: Easing.linear })));
  }, [bit, t]);
  const style = useAnimatedStyle(() => {
    const v = t.get();
    return {
      opacity: v === 0 ? 0 : v > 0.8 ? (1 - v) * 5 : 1,
      transform: [
        { translateX: bit.x * width + Math.sin(v * 5) * bit.drift },
        // Pops up a little, then falls.
        { translateY: height * (1.15 * v * v - 0.25 * v) },
        { rotate: `${v * bit.spin}deg` },
        { rotateX: `${v * bit.spin * 1.6}deg` },
      ],
    };
  });
  return <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width: bit.w, height: bit.h, borderRadius: 2, backgroundColor: bit.color }, style]} />;
}

export function Confetti({ count = 36 }: { count?: number }) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduce = useReducedMotion();
  const [bits] = useState<Bit[]>(() =>
    Array.from({ length: count }, (_, i) => ({
      x: Math.random(),
      drift: 20 + Math.random() * 40,
      delay: Math.random() * 350,
      spin: (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 480),
      w: 7 + Math.random() * 5,
      h: 10 + Math.random() * 8,
      color: [...colors.topics, colors.cta][i % 7],
      duration: 1700 + Math.random() * 900,
    })),
  );
  if (reduce) return null;
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      {bits.map((b, i) => (
        <Piece key={i} bit={b} width={width} height={height} />
      ))}
    </View>
  );
}
