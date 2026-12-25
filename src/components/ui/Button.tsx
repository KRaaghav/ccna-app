// Raised buttons: a colored face sitting on a darker edge. Pressing pushes the
// face down onto the edge, with a light tap you can feel.

import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { inkOn, pressSpring, radius, shade, space, useTheme } from '../../theme';
import { Icon, IconName } from './Icon';
import { Pressy } from './Pressy';
import { Txt } from './Text';

export type ButtonKind = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'success' | 'danger';

const EDGE = 3;

export function Button({
  title,
  onPress,
  kind = 'primary',
  size = 'lg',
  icon,
  iconRight,
  disabled,
  loading,
  style,
  accessibilityHint,
  full = true,
}: {
  title: string;
  onPress?: () => void;
  kind?: ButtonKind;
  size?: 'md' | 'lg';
  icon?: IconName;
  iconRight?: IconName;
  disabled?: boolean;
  loading?: boolean;
  /** Outer layout only (flex, margins). */
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  /** Stretch to the container width (default). */
  full?: boolean;
}) {
  const { colors } = useTheme();
  const down = useSharedValue(0);
  const press = useAnimatedStyle(() => ({ transform: [{ translateY: down.get() }] }));
  const off = !!(disabled || loading);
  const flat = kind === 'tertiary';
  const outlined = kind === 'secondary' || kind === 'destructive';
  const bg = {
    primary: colors.cta,
    secondary: colors.surface,
    tertiary: 'transparent',
    destructive: colors.surface,
    success: colors.success,
    danger: colors.danger,
  }[kind];
  const fg = {
    primary: colors.onCta,
    secondary: colors.accent,
    tertiary: colors.accent,
    destructive: colors.danger,
    success: inkOn(colors.success),
    danger: inkOn(colors.danger),
  }[kind];
  const idle = disabled && !flat;
  const face = idle ? colors.surfaceMuted : bg;
  const edge = idle ? colors.border : outlined ? colors.border : flat ? 'transparent' : shade(bg);
  const ink = idle ? colors.textSecondary : fg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: off, busy: !!loading }}
      disabled={off}
      hitSlop={4}
      onPressIn={() => down.set(withSpring(flat ? 1 : EDGE, pressSpring))}
      onPressOut={() => down.set(withSpring(0, pressSpring))}
      onPress={() => onPress?.()}
      style={[{ alignSelf: full ? 'stretch' : 'flex-start' }, style]}
    >
      <View style={{ borderRadius: radius.md, backgroundColor: edge, paddingBottom: flat ? 0 : EDGE }}>
        <Animated.View
          style={[
            {
              minHeight: size === 'lg' ? 50 : 42,
              // A short label in a narrow button needs its room for the word.
              paddingHorizontal: size === 'lg' ? space.xl : !icon && !iconRight && title.length < 6 ? space.xs : space.md,
              paddingVertical: space.xs,
              borderRadius: radius.md,
              borderWidth: outlined ? 1 : 0,
              borderColor: colors.border,
              backgroundColor: face,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: space.xs,
            },
            press,
          ]}
        >
          {loading ? (
            <ActivityIndicator color={ink} />
          ) : (
            <>
              {icon && <Icon name={icon} solid size={20} color={ink} />}
              <Txt variant={size === 'lg' ? 'headline' : 'subhead'} weight="700" color={ink} maxFontSizeMultiplier={1.6} numberOfLines={2} center style={{ flexShrink: 1 }}>
                {title}
              </Txt>
              {iconRight && <Icon name={iconRight} solid size={18} color={ink} />}
            </>
          )}
        </Animated.View>
      </View>
    </Pressable>
  );
}

/** Round icon-only button (close, settings, bookmark). Always labeled for VoiceOver. */
export function IconButton({
  icon,
  label,
  onPress,
  solid,
  color,
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  solid?: boolean;
  color?: string;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressy
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      pressScale={0.85}
      style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name={icon} solid={solid} color={color ?? colors.text} />
    </Pressy>
  );
}
