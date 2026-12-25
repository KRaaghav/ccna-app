import React from 'react';
import { View } from 'react-native';
import { inkOn, useTheme } from '../../theme';
import { Icon, Txt } from '../ui';

/** First letter of the name, in a color that stays the same for that name. */
export function Avatar({ name, size = 40 }: { name?: string; size?: number }) {
  const { colors } = useTheme();
  const color = name ? colors.topics[[0, 2, 4, 5][[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 4]] : colors.surfaceMuted;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      {name ? (
        <Txt weight="700" color={inkOn(color)} maxFontSizeMultiplier={1} style={{ fontSize: size * 0.44, lineHeight: size * 0.58 }}>
          {[...name.trim()][0]?.toUpperCase()}
        </Txt>
      ) : (
        <Icon name="user" solid size={size * 0.55} color={colors.textSecondary} />
      )}
    </View>
  );
}
