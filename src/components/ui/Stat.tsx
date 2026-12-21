import React from 'react';
import { StyleSheet, View } from 'react-native';
import { numeric, radius, space, useTheme } from '../../theme';
import { Icon, IconName } from './Icon';
import { Txt } from './Text';

export function StatTile({ label, value, icon, color }: { label: string; value: string | number; icon?: IconName; color?: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={{
        flex: 1,
        minWidth: 96,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: space.sm,
        gap: 4,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {icon && <Icon name={icon} size={16} color={color ?? colors.textSecondary} solid />}
        <Txt variant="footnote" tone="secondary" numberOfLines={1}>
          {label}
        </Txt>
      </View>
      <Txt variant="title2" style={numeric} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
    </View>
  );
}

export function Row({ children, gap = space.sm, wrap }: { children: React.ReactNode; gap?: number; wrap?: boolean }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap' }}>{children}</View>;
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

export function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  return `${m}:${String(sec % 60).padStart(2, '0')}`;
}
