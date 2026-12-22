// Quiz progress as a line with one stop per question. Long quizzes use a bar.

import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, ZoomIn } from 'react-native-reanimated';
import { progressSpring, useTheme } from '../../theme';
import { Icon, ProgressBar } from '../ui';

const MAX_STOPS = 12;

export function QuizLine({ total, index, results, progress }: { total: number; index: number; /** One per answered question; undefined while hidden in exam modes. */ results: (boolean | undefined)[]; progress: number }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const at = total > 1 ? Math.min(index, total - 1) / (total - 1) : 0;
  const v = useSharedValue(at);
  useEffect(() => {
    v.set(withSpring(at, progressSpring));
  }, [at, v]);
  const track = Math.max(0, width - 26);
  const fill = useAnimatedStyle(() => ({ width: v.get() * track }));
  if (total > MAX_STOPS || total < 2) return <ProgressBar value={progress} height={12} color={colors.topics[2]} label="Quiz progress" />;
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Question ${Math.min(index + 1, total)} of ${total}`}
      style={{ height: 28, justifyContent: 'center' }}
    >
      <View style={{ position: 'absolute', left: 13, width: track, height: 8, backgroundColor: colors.border }} />
      <Animated.View style={[{ position: 'absolute', left: 13, height: 8, backgroundColor: colors.topics[0] }, fill]} />
      {width > 0 &&
        Array.from({ length: total }, (_, i) => {
          const r = results[i];
          const answered = i < results.length;
          const now = i === index && !answered;
          const size = now ? 26 : answered ? 22 : 16;
          const bg = !answered ? colors.background : r === undefined ? colors.text : r ? colors.success : colors.danger;
          return (
            <Animated.View
              key={`${i}${answered}`}
              entering={answered ? ZoomIn.springify().damping(9) : undefined}
              style={{
                position: 'absolute',
                left: 13 + (track * i) / (total - 1) - size / 2,
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: bg,
                borderWidth: answered ? 0 : now ? 5 : 3,
                borderColor: colors.text,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {answered && r !== undefined && <Icon name={r ? 'check' : 'close'} solid size={14} color={colors.background} />}
            </Animated.View>
          );
        })}
    </View>
  );
}
