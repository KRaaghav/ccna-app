import React from 'react';
import { View } from 'react-native';
import { inkOn, topicColor, useTheme } from '../theme';
import { Txt } from './ui';

/** An exam section's number on its line color. */
export function SectionDot({ id, size = 34 }: { id: number; size?: number }) {
  const { colors } = useTheme();
  const color = topicColor(colors, id);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Txt variant="headline" weight="800" color={inkOn(color)} maxFontSizeMultiplier={1.1}>
        {id}
      </Txt>
    </View>
  );
}
