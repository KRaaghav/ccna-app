// The focus timer's loop line: a train goes round once per block.

import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { ringPoint } from '../lib/focusRing';
import { useTheme } from '../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const STROKE = 14;

export function FocusLoop({ progress, color, size, children }: { progress: number; color: string; size: number; children: React.ReactNode }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const r = (size - 40) / 2;
  const c = 2 * Math.PI * r;
  const p = useSharedValue(progress);
  useEffect(() => {
    // Half-second ticks blend into one steady movement.
    p.set(reduce ? progress : withTiming(progress, { duration: 500, easing: Easing.linear }));
  }, [p, progress, reduce]);
  const line = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.get()) }));
  const train = useAnimatedStyle(() => {
    const a = p.get() * 2 * Math.PI - Math.PI / 2;
    return { transform: [{ translateX: size / 2 + r * Math.cos(a) - 17 }, { translateY: size / 2 + r * Math.sin(a) - 13 }, { rotate: `${p.get() * 360}deg` }] };
  });
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={STROKE} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={STROKE} fill="none" strokeDasharray={`${c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} animatedProps={line} />
        {[0, 0.25, 0.5, 0.75].map((q) => {
          const s = ringPoint(size, r, q);
          return <Circle key={q} cx={s.x} cy={s.y} r={9} fill={progress > q ? '#FFFFFF' : colors.hero} stroke="#FFFFFF" strokeWidth={4} />;
        })}
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 34, height: 26, borderRadius: 8, backgroundColor: colors.cta, borderWidth: 4, borderColor: '#FFFFFF' }, train]} />
      {children}
    </View>
  );
}
