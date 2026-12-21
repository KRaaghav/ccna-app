// iOS-style grouped lists: a section header, then rows inside one rounded card.

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { HapticKind } from '../../hooks/useHaptics';
import { radius, space, useTheme } from '../../theme';
import { Icon, IconName } from './Icon';
import { Pressy } from './Pressy';
import { Txt } from './Text';

export function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.sm, marginBottom: -space.xxs, minHeight: 28 }}>
      <Txt variant="title3" accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </Txt>
      {action}
    </View>
  );
}

export function ListGroup({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
        overflow: 'hidden',
      }}
    >
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 64 }} />}
          {child}
        </View>
      ))}
    </View>
  );
}

/** Icon in a soft tinted square, like iOS Settings. */
export function IconBadge({ name, color, size = 36 }: { name: IconName; color?: string; size?: number }) {
  const { colors } = useTheme();
  const c = color ?? colors.accent;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 3.2,
        backgroundColor: c + '1F', // ~12% tint of the same color
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={name} size={size * 0.56} color={c} />
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  icon,
  iconColor,
  right,
  value,
  onPress,
  chevron = !!onPress,
  haptic = 'none',
  accessibilityLabel,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: string;
  right?: React.ReactNode;
  value?: string;
  onPress?: () => void;
  chevron?: boolean;
  haptic?: HapticKind;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm, minHeight: 56 }}>
      {icon && <IconBadge name={icon} color={iconColor} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="body">{title}</Txt>
        {subtitle ? (
          <Txt variant="footnote" tone="secondary">
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {value ? (
        <Txt variant="body" tone="secondary">
          {value}
        </Txt>
      ) : null}
      {right}
      {chevron && <Icon name="chevronRight" size={18} color={colors.textTertiary} />}
    </View>
  );
  const label = accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ');
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label}>
        {body}
      </View>
    );
  }
  return (
    <Pressy onPress={onPress} haptic={haptic} pressScale={0.985} accessibilityLabel={label}>
      {body}
    </Pressy>
  );
}
