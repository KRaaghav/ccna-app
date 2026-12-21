// Badge medal: a metallic disc (bronze / silver / gold, or the section color)
// with a Heroicon in the middle. Locked medals are flat gray with a lock.

import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Badge } from '../lib/badges';
import { topicColor, useTheme } from '../theme';
import { Icon } from './ui';

const METALS = {
  bronze: ['#E2A66B', '#9A5B2C'],
  silver: ['#E4E8EF', '#8A93A3'],
  gold: ['#FFD96A', '#C98A12'],
} as const;

export function Medal({ badge, earned, size = 72 }: { badge: Badge; earned: boolean; size?: number }) {
  const { colors } = useTheme();
  const [top, bottom] =
    badge.tier === 'section' ? [topicColor(colors, badge.section ?? 1), topicColor(colors, badge.section ?? 1)] : METALS[badge.tier];
  const id = `medal-${badge.id}`;
  const r = size / 2;
  return (
    <View style={{ width: size, height: size }} accessible={false}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} />
            <Stop offset="1" stopColor={bottom} />
          </LinearGradient>
        </Defs>
        <Circle cx={r} cy={r} r={r - 1} fill={earned ? `url(#${id})` : colors.surfaceMuted} />
        {/* inner ring gives the coin its edge */}
        <Circle cx={r} cy={r} r={r - size * 0.1} fill="none" stroke={earned ? 'rgba(255,255,255,0.55)' : colors.border} strokeWidth={2} />
        {earned && <Circle cx={r} cy={r} r={r - size * 0.1 - 3} fill="rgba(0,0,0,0.12)" />}
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={badge.icon} solid size={size * 0.42} color={earned ? '#FFFFFF' : colors.textTertiary} />
      </View>
      {!earned && (
        <View
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: size * 0.34,
            height: size * 0.34,
            borderRadius: size * 0.17,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="lock" size={size * 0.18} color={colors.textSecondary} />
        </View>
      )}
    </View>
  );
}
