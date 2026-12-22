import React from 'react';
import { StyleProp, View, ViewProps, ViewStyle } from 'react-native';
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
          borderWidth: muted ? 0 : 2,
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
      haptic="light"
      pressScale={0.99}
      sink={3}
      {...rest}
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: space.md,
          gap: space.xs,
          borderWidth: 2,
          borderBottomWidth: 5,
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
