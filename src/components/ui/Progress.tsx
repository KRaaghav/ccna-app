import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { progressSpring, radius, useTheme } from '../../theme';
import { Txt } from './Text';

const clamp = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

export function ProgressBar({ value, color, height = 10, label, track }: { value: number; color?: string; track?: string; height?: number; label?: string }) {
  const { colors } = useTheme();
  const v = useSharedValue(0);
  const target = clamp(value);
  useEffect(() => {
    v.set(withSpring(target, progressSpring));
  }, [target, v]);
  const fill = useAnimatedStyle(() => ({ width: `${v.get() * 100}%` }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(target * 100) }}
      style={{ height, borderRadius: radius.pill, backgroundColor: track ?? colors.surfaceMuted, overflow: 'hidden' }}
    >
      <Animated.View style={[{ height, borderRadius: radius.pill, backgroundColor: color ?? colors.accent }, fill]} />
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function ProgressRing({
  value,
  size = 64,
  stroke = 7,
  color,
  label,
  caption,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  /** Text in the middle; defaults to the percentage. */
  label?: string;
  /** Text under the ring. */
  caption?: string;
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const target = clamp(value);
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(withSpring(target, progressSpring));
  }, [target, v]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - v.get()) }));
  const pct = `${Math.round(target * 100)}%`;
  return (
    <View accessible accessibilityLabel={`${caption ?? ''} ${pct}`.trim()} style={{ alignItems: 'center', gap: 6 }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceMuted} strokeWidth={stroke} fill="none" />
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color ?? colors.accent}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
            animatedProps={props}
            // start at 12 o'clock
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        {children ?? (
          <Txt variant={size >= 120 ? 'title1' : size >= 80 ? 'title3' : 'footnote'} weight="700" maxFontSizeMultiplier={1.3}>
            {label ?? pct}
          </Txt>
        )}
      </View>
      {caption ? (
        <Txt variant="caption" tone="secondary" center numberOfLines={2} style={{ maxWidth: size + 24 }}>
          {caption}
        </Txt>
      ) : null}
    </View>
  );
}
