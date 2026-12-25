// Base pressable: springy scale-down on press and a minimum
// 44pt touch target. Every tappable thing in the app is built on this.

import React from 'react';
import { Platform, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { pressSpring, TOUCH } from '../../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressyProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** How far to shrink while pressed (1 = no animation). */
  pressScale?: number;
  /** How many points to sink while pressed, for raised surfaces. */
  sink?: number;
  children?: React.ReactNode;
}

/** Browsers need the state as aria attributes, and each role has its own. */
function webState(role: string | undefined, s: PressableProps['accessibilityState']) {
  if (Platform.OS !== 'web' || !s) return null;
  const picked = s.checked ?? s.selected;
  return {
    ...(role === 'radio' || role === 'checkbox' || role === 'switch' ? { 'aria-checked': !!picked } : role === 'tab' ? { 'aria-selected': !!s.selected } : role !== 'link' && s.selected !== undefined ? { 'aria-pressed': s.selected } : null),
    ...(s.expanded !== undefined ? { 'aria-expanded': s.expanded } : null),
  };
}

export function Pressy({ style, pressScale = 0.97, sink = 0, onPressIn, onPressOut, onPress, disabled, children, ...rest }: PressyProps) {
  const scale = useSharedValue(1);
  const down = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: down.get() }, { scale: scale.get() }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={8}
      {...rest}
      {...webState(rest.accessibilityRole ?? 'button', rest.accessibilityState)}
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
      onPress={onPress}
      style={[{ minHeight: TOUCH, justifyContent: 'center' }, style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}
