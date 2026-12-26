// The colored band at the top of each tab, with the exam's lines curving through it.

import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useDesk } from '../../hooks/useDesk';
import { GUTTER, inkOnSmall, radius, space } from '../../theme';
import { LightStatusBar } from '../LightStatusBar';
import { Txt } from './Text';

export function TabHeader({ title, subtitle, right, color }: { title: string; subtitle?: string; right?: React.ReactNode; color: string }) {
  const desk = useDesk();
  const ink = inkOnSmall(color);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        backgroundColor: color,
        overflow: 'hidden',
        minHeight: 84,
        padding: GUTTER,
        ...(desk ? { borderRadius: radius.lg } : { marginHorizontal: -GUTTER, marginTop: -GUTTER, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }),
      }}
    >
      {!desk && ink === '#FFFFFF' && <LightStatusBar />}
      <Svg width={220} height={140} viewBox="0 0 220 140" style={{ position: 'absolute', right: 0, bottom: 0 }} pointerEvents="none">
        {[0, 1, 2, 3].map((i) => (
          <Path key={i} d={`M${40 + i * 26} 140V${112 - i * 4}Q${40 + i * 26} ${84 - i * 16} ${68 + i * 26} ${84 - i * 16}H220`} stroke={ink} strokeOpacity={0.16} strokeWidth={10} fill="none" />
        ))}
      </Svg>
      <View style={{ flex: 1 }}>
        <Txt variant="largeTitle" color={ink} accessibilityRole="header" maxFontSizeMultiplier={1.5}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt variant="subhead" weight="600" color={ink}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </View>
  );
}
