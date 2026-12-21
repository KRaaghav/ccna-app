import React from 'react';
import { StyleProp, StyleSheet, View, ViewProps, ViewStyle } from 'react-native';
import { radius, space, useTheme } from '../../theme';
import { Pressy, PressyProps } from './Pressy';

export function Card({ style, children, muted, ...rest }: ViewProps & { muted?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: muted ? colors.surfaceMuted : colors.surface,
          borderRadius: radius.lg,
          padding: space.md,
          gap: space.xs,
          borderWidth: muted ? 0 : StyleSheet.hairlineWidth,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function CardButton({ style, children, ...rest }: PressyProps & { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <Pressy
      {...rest}
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: space.md,
          gap: space.xs,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          justifyContent: 'flex-start',
        },
        style,
      ]}
    >
      {children}
    </Pressy>
  );
}
