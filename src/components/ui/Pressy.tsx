// Base pressable: springy scale-down on press, optional haptic, and a minimum
// 44pt touch target. Every tappable thing in the app is built on this.

import React from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { HapticKind, useHaptics } from '../../hooks/useHaptics';
import { pressSpring, TOUCH } from '../../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressyProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  haptic?: HapticKind;
  /** How far to shrink while pressed (1 = no animation). */
  pressScale?: number;
  /** How many points to sink while pressed, for raised surfaces. */
  sink?: number;
  children?: React.ReactNode;
}

export function Pressy({ style, haptic = 'none', pressScale = 0.97, sink = 0, onPressIn, onPressOut, onPress, disabled, children, ...rest }: PressyProps) {
  const scale = useSharedValue(1);
  const down = useSharedValue(0);
  const haptics = useHaptics();
  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: down.get() }, { scale: scale.get() }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={8}
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        scale.set(withSpring(pressScale, pressSpring));
        if (sink) down.set(withSpring(sink, pressSpring));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, pressSpring));
        if (sink) down.set(withSpring(0, pressSpring));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        haptics.play(haptic);
        onPress?.(e);
      }}
      style={[{ minHeight: TOUCH, justifyContent: 'center' }, style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}
