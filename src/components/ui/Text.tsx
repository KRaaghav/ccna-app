import React from 'react';
import { Text as RNText, TextProps } from 'react-native';
import { Colors, fontForWeight, type, TypeVariant, useTheme } from '../../theme';

export type TextTone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'success' | 'danger' | 'warning' | 'ai' | 'onAccent';

const TONE: Record<TextTone, keyof Colors> = {
  primary: 'text',
  secondary: 'textSecondary',
  tertiary: 'textTertiary',
  accent: 'accent',
  success: 'success',
  danger: 'danger',
  warning: 'warning',
  ai: 'ai',
  onAccent: 'onAccent',
};

export interface TxtProps extends TextProps {
  variant?: TypeVariant;
  tone?: TextTone;
  /** Raw color; prefer `tone`. */
  color?: string;
  center?: boolean;
  weight?: '400' | '500' | '600' | '700' | '800';
}

/** All text in the app. Scales with the system text size (capped at 2× to keep layouts intact). */
export function Txt({ variant = 'body', tone = 'primary', color, center, weight, style, ...rest }: TxtProps) {
  const { colors } = useTheme();
  // Overpass has one family per weight, so the weight picks the family instead of fontWeight.
  const face =
    variant === 'mono' ? weight && { fontWeight: weight } : { fontFamily: fontForWeight(weight ?? type[variant].fontWeight), fontWeight: 'normal' as const };
  return (
    <RNText
      maxFontSizeMultiplier={2}
      {...rest}
      style={[
        type[variant],
        { color: color ?? (colors[TONE[tone]] as string) },
        center && { textAlign: 'center' },
        face,
        style,
      ]}
    />
  );
}
