// iOS-style grouped lists: a section header, then rows inside one rounded card.

import React from 'react';
import { View } from 'react-native';
import { inkOn, radius, space, useTheme } from '../../theme';
import { Icon, IconName } from './Icon';
import { Pressy } from './Pressy';
import { Txt } from './Text';

export function SectionHeader({ title, body, action, ink }: { title: string; /** What this part of the screen is for. */ body?: string; action?: React.ReactNode; /** Text color, on a dark page. */ ink?: string }) {
  const row = (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.sm, marginBottom: -space.xxs, minHeight: 28 }}>
      <Txt variant="title2" color={ink} accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </Txt>
      {action}
    </View>
  );
  if (!body) return row;
  return (
    <View style={{ gap: space.xs }}>
      {row}
      <Txt variant="callout" tone="secondary" color={ink}>
        {body}
      </Txt>
    </View>
  );
}

export function ListGroup({ children, inset = 50 }: { children: React.ReactNode; /** Where the dividers start. */ inset?: number }) {
  const { colors } = useTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
      }}
    >
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 && <View style={{ height: 1, backgroundColor: colors.border, marginLeft: inset }} />}
          {child}
        </View>
      ))}
    </View>
  );
}

/** Solid icon on a colored tile. */
export function IconBadge({ name, color, size = 38 }: { name: IconName; color?: string; size?: number }) {
  const { colors } = useTheme();
  const c = color ?? colors.accent;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 3.6,
        backgroundColor: c,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={name} solid size={size * 0.56} color={inkOn(c)} />
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  icon,
  iconColor,
  lead,
  right,
  value,
  onPress,
  chevron = !!onPress,
  accessibilityLabel,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: string;
  /** Drawn in place of an icon. */
  lead?: React.ReactNode;
  right?: React.ReactNode;
  value?: string;
  onPress?: () => void;
  chevron?: boolean;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm, minHeight: 52 }}>
      {lead}
      {icon && <Icon name={icon} solid size={22} color={iconColor ?? colors.textSecondary} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="headline">{title}</Txt>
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
    <Pressy onPress={onPress} pressScale={0.985} accessibilityLabel={label}>
      {body}
    </Pressy>
  );
}
