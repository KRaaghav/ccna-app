// Pip, Uplink's helper: a little round router with an antenna.
// Pure SVG (no image assets) so it's crisp at any size and follows the theme.

import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { useTheme } from '../theme';
import { Txt } from './ui';

export type MascotMood = 'happy' | 'thinking' | 'cheer' | 'calm';

export function Mascot({ size = 72, mood = 'happy', bob = true }: { size?: number; mood?: MascotMood; bob?: boolean }) {
  const { colors, isDark } = useTheme();
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (bob && !reduce) {
      y.set(withRepeat(withSequence(withTiming(-3, { duration: 1100 }), withTiming(0, { duration: 1100 })), -1));
    }
  }, [bob, reduce, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  const body = colors.accent;
  const belly = isDark ? '#2A2766' : '#EEEDFE';
  const ink = '#1A1840';
  // Mouth and eyes change with mood.
  const eyes =
    mood === 'cheer' ? (
      <>
        <Path d="M33 52 q5 -6 10 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
        <Path d="M57 52 q5 -6 10 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
      </>
    ) : mood === 'calm' ? (
      <>
        <Path d="M33 52 q5 5 10 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
        <Path d="M57 52 q5 5 10 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
      </>
    ) : (
      <>
        <Ellipse cx={38} cy={51} rx={6} ry={7} fill="#FFFFFF" />
        <Ellipse cx={62} cy={51} rx={6} ry={7} fill="#FFFFFF" />
        <Circle cx={39} cy={mood === 'thinking' ? 48 : 52} r={3.4} fill={ink} />
        <Circle cx={63} cy={mood === 'thinking' ? 48 : 52} r={3.4} fill={ink} />
      </>
    );
  const mouth =
    mood === 'thinking' ? (
      <Circle cx={50} cy={66} r={3} fill={ink} />
    ) : mood === 'cheer' ? (
      <Path d="M41 62 q9 10 18 0 z" fill={ink} />
    ) : (
      <Path d="M43 63 q7 6 14 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
    );

  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {/* antenna with a little signal light */}
        <Line x1={50} y1={22} x2={50} y2={10} stroke={body} strokeWidth={3.5} strokeLinecap="round" />
        <Circle cx={50} cy={8} r={5} fill={colors.warning} />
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
          borderRadius: 18,
          borderBottomLeftRadius: 4,
          padding: 12,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Txt variant="callout">{text}</Txt>
      </View>
    </View>
  );
}
