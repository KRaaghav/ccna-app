// The intro's line map, which draws itself one line at a time.

import React, { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { LINES, lineLength, MAP_H, MAP_W, pathOf, TERMINUS } from '../lib/lineMap';
import { Topic, TOPIC_IDS } from '../lib/types';
import { topicColor, useTheme } from '../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

function DrawnLine({ id, color, delay }: { id: Topic; color: string; delay: number }) {
  const reduce = useReducedMotion();
  const length = lineLength(id);
  const t = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) t.set(withDelay(delay, withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) })));
  }, [delay, reduce, t]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - t.get()) }));
  return <AnimatedPath d={pathOf(LINES[id].points)} stroke={color} strokeWidth={11} strokeLinejoin="round" fill="none" strokeDasharray={`${length} ${length}`} animatedProps={props} />;
}

export function DrawnMap({ max = Infinity }: { max?: number }) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  // Leaves room for the words and buttons on short phones.
  const w = Math.min(max, width - 48, (Math.min(height * 0.42, height - 440) * MAP_W) / MAP_H);
  return (
    <View accessible={false}>
      <Svg width={w} height={(w * MAP_H) / MAP_W} viewBox={`0 0 ${MAP_W} ${MAP_H}`}>
        {TOPIC_IDS.map((id, i) => (
          <DrawnLine key={id} id={id} color={topicColor(colors, id)} delay={200 + i * 170} />
        ))}
        <Rect x={TERMINUS.x} y={TERMINUS.y} width={TERMINUS.w} height={TERMINUS.h} rx={12} fill={colors.cta} stroke={colors.text} strokeWidth={4} />
      </Svg>
    </View>
  );
}
