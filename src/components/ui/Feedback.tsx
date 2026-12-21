// Loading skeletons and empty states.

import React, { useEffect } from 'react';
import { DimensionValue, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { radius, space, useTheme } from '../../theme';
import { Button } from './Button';
import { Icon, IconName } from './Icon';
import { Txt } from './Text';

/** A pulsing placeholder block. Stays still when Reduce Motion is on. */
export function Skeleton({ width = '100%', height = 16, round }: { width?: DimensionValue; height?: number; round?: boolean }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const o = useSharedValue(0.55);
  useEffect(() => {
    if (!reduce) o.set(withRepeat(withTiming(1, { duration: 750 }), -1, true));
  }, [o, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: o.get() }));
  return (
    <Animated.View
      style={[{ width, height, borderRadius: round ? height / 2 : radius.sm, backgroundColor: colors.surfaceMuted }, style]}
    />
  );
}

/** Generic page skeleton: a header block and a few card-shaped rows. */
export function SkeletonScreen({ rows = 4 }: { rows?: number }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel="Loading" style={{ gap: space.md }}>
      <Skeleton height={120} />
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md }}>
          <Skeleton width={36} height={36} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="60%" />
            <Skeleton width="35%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xxl, paddingHorizontal: space.lg }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={34} color={colors.accent} />
      </View>
      <Txt variant="title3" center accessibilityRole="header">
        {title}
      </Txt>
      {body ? (
        <Txt variant="subhead" tone="secondary" center>
          {body}
        </Txt>
      ) : null}
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} full={false} style={{ marginTop: space.xs }} /> : null}
    </View>
  );
}
