// A network jack you plug a cable into. Used by Port Rush and the intro.

import React from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { space, useTheme } from '../theme';
import { Pressy, Txt } from './ui';

export function Jack({ label, plug, mark, onPress, disabled }: { label: string; plug: boolean; mark?: 'right' | 'wrong'; onPress: () => void; disabled: boolean }) {
  const { colors } = useTheme();
  const light = mark === 'right' ? '#0FA958' : mark === 'wrong' ? '#E4002B' : '#A9A89D';
  return (
    <Pressy onPress={onPress} disabled={disabled} haptic="none" pressScale={0.95} accessibilityLabel={`Port ${label}`} style={{ flexBasis: '46%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: space.xs }}>
      <View style={{ width: 104, height: 92 }}>
        <Svg width={104} height={92} viewBox="0 0 104 92">
          <Rect width={104} height={92} rx={9} fill={mark === 'right' ? '#BFE6CF' : mark === 'wrong' ? '#F2B9C1' : '#B4B3A8'} />
          <Path d="M14 14h76v52H72v14H32V66H14z" fill="#1A2223" />
          <Path d="M26 14v10M36 14v10M46 14v10M58 14v10M68 14v10M78 14v10" stroke="#D9A93A" strokeWidth={4} />
          <Rect x={6} y={78} width={12} height={8} rx={2} fill={light} />
          <Rect x={86} y={78} width={12} height={8} rx={2} fill={light} />
        </Svg>
        {plug && (
          <Animated.View entering={FadeInDown.duration(130)} style={{ position: 'absolute', left: 27, top: 22 }}>
            <Svg width={50} height={70} viewBox="0 0 50 70">
              <Rect width={50} height={56} rx={6} fill={mark === 'wrong' ? '#E4002B' : '#3E8BFF'} />
              <Rect x={14} width={22} height={26} fill="rgba(255,255,255,0.45)" />
              <Rect x={18} y={54} width={14} height={16} fill={mark === 'wrong' ? '#A80020' : '#2C67C4'} />
            </Svg>
          </Animated.View>
        )}
      </View>
      <Txt variant="title3" color={colors.plateInk} center maxFontSizeMultiplier={1.2} style={{ fontVariant: ['tabular-nums'] }}>
        {label}
      </Txt>
    </Pressy>
  );
}
