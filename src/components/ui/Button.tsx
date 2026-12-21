import React from 'react';
import { ActivityIndicator, StyleProp, View, ViewStyle } from 'react-native';
import { HapticKind } from '../../hooks/useHaptics';
import { radius, space, useTheme } from '../../theme';
import { Icon, IconName } from './Icon';
import { Pressy } from './Pressy';
import { Txt } from './Text';

export type ButtonKind = 'primary' | 'secondary' | 'tertiary' | 'destructive';

export function Button({
  title,
  onPress,
  kind = 'primary',
  size = 'lg',
  icon,
  iconRight,
  disabled,
  loading,
  haptic,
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
  haptic?: HapticKind;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  /** Stretch to the container width (default). */
  full?: boolean;
}) {
  const { colors } = useTheme();
  const bg = { primary: colors.accent, secondary: colors.accentSoft, tertiary: 'transparent', destructive: colors.dangerSoft }[kind];
  const fg = { primary: colors.onAccent, secondary: colors.accent, tertiary: colors.accent, destructive: colors.danger }[kind];
  const height = size === 'lg' ? 52 : 44;
  return (
    <Pressy
      onPress={onPress}
      disabled={disabled || loading}
      haptic={haptic ?? (kind === 'primary' ? 'light' : 'none')}
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={[
        {
          minHeight: height,
          paddingHorizontal: size === 'lg' ? space.xl : space.md,
          borderRadius: radius.pill,
          backgroundColor: bg,
          opacity: disabled ? 0.45 : 1,
          alignSelf: full ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs }}>
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : (
          <>
            {icon && <Icon name={icon} size={20} color={fg} />}
            <Txt variant={size === 'lg' ? 'headline' : 'subhead'} weight="600" color={fg} maxFontSizeMultiplier={1.6} numberOfLines={2} center>
              {title}
            </Txt>
            {iconRight && <Icon name={iconRight} size={18} color={fg} />}
          </>
        )}
      </View>
    </Pressy>
  );
}

/** Round icon-only button (close, settings, bookmark). Always labeled for VoiceOver. */
export function IconButton({
  icon,
  label,
  onPress,
  solid,
  color,
  haptic = 'selection',
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  solid?: boolean;
  color?: string;
  haptic?: HapticKind;
}) {
  const { colors } = useTheme();
  return (
    <Pressy
      onPress={onPress}
      haptic={haptic}
      accessibilityLabel={label}
      pressScale={0.9}
      style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name={icon} solid={solid} color={color ?? colors.text} />
    </Pressy>
  );
}
