// A score as a train arriving along a line, with the target marked.

import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useTheme } from '../theme';
import { Txt } from './ui';

const TRAIN = 38;

export function ScoreLine({ pct, target, color }: { pct: number; target?: number; color: string }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const w = useSharedValue(0);
  const p = useSharedValue(reduce ? pct : 0);
  useEffect(() => {
    p.set(reduce ? pct : withDelay(200, withTiming(pct, { duration: 900, easing: Easing.out(Easing.cubic) })));
  }, [p, pct, reduce]);
  const line = useAnimatedStyle(() => ({ width: ((w.get() - TRAIN) * p.get()) / 100 + TRAIN / 2 }));
  const train = useAnimatedStyle(() => ({ transform: [{ translateX: ((w.get() - TRAIN) * p.get()) / 100 }] }));
  return (
    <View accessible accessibilityLabel={target ? `${pct} percent. The target is ${target} percent.` : `${pct} percent`} style={{ paddingBottom: target ? 24 : 0 }}>
      <View onLayout={(e) => w.set(e.nativeEvent.layout.width)} style={{ height: 30, justifyContent: 'center' }}>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.2)' }} />
        <Animated.View style={[{ position: 'absolute', left: 0, height: 10, borderRadius: 5, backgroundColor: color }, line]} />
        {target ? <View style={{ position: 'absolute', left: `${target}%`, marginLeft: -9, width: 18, height: 18, borderRadius: 9, borderWidth: 4, borderColor: colors.onHero, backgroundColor: colors.hero }} /> : null}
        <Animated.View style={[{ position: 'absolute', left: 0, width: TRAIN, height: 26, borderRadius: 8, borderWidth: 4, borderColor: colors.onHero, backgroundColor: colors.cta }, train]} />
      </View>
      {target ? (
        <Txt variant="footnote" weight="700" color={colors.onHero} style={{ position: 'absolute', right: 0, bottom: 0 }}>
          Aim for {target}%
        </Txt>
      ) : null}
    </View>
  );
}
