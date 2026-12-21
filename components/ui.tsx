// Small building blocks every screen uses. Keeping them here makes the look
// consistent and keeps screens short.

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  PressableProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewProps,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { radius, space } from '../lib/theme';

// ---------- Text ----------

type Variant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption' | 'mono';

const variantStyle: Record<Variant, TextStyle> = {
  display: { fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.3 },
  heading: { fontSize: 19, fontWeight: '700' },
  body: { fontSize: 17, lineHeight: 24 },
  label: { fontSize: 15, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18 },
  mono: { fontSize: 15, fontFamily: 'Menlo', lineHeight: 21 },
};

export function Txt({
  variant = 'body',
  muted,
  color,
  center,
  style,
  ...rest
}: TextProps & { variant?: Variant; muted?: boolean; color?: string; center?: boolean }) {
  const { colors } = useTheme();
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={1.8}
      style={[
        variantStyle[variant],
        { color: color ?? (muted ? colors.textMuted : colors.text) },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}

// ---------- Layout ----------

export function Screen({
  children,
  scroll = true,
  padded = true,
  edges = ['top'],
}: {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edges?: ('top' | 'bottom')[];
}) {
  const { colors } = useTheme();
  const inner = padded ? { padding: space.lg, paddingBottom: space.xxl * 2, gap: space.lg } : undefined;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={inner} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ style, children, alt, ...rest }: ViewProps & { alt?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: alt ? colors.cardAlt : colors.card,
          borderRadius: radius.lg,
          padding: space.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          gap: space.sm,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Row({ style, children, gap = space.sm, ...rest }: ViewProps & { gap?: number }) {
  return (
    <View {...rest} style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>
      {children}
    </View>
  );
}

export function Spacer() {
  return <View style={{ flex: 1 }} />;
}

// ---------- Pressables ----------

export function PressableCard({
  style,
  children,
  accessibilityLabel,
  ...rest
}: PressableProps & { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      {...rest}
      style={({ pressed }) => [
        {
          backgroundColor: colors.card,
          borderRadius: radius.lg,
          padding: space.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          gap: space.sm,
          transform: [{ scale: pressed ? 0.98 : 1 }],
          opacity: pressed ? 0.9 : 1,
        },
        style as ViewStyle,
      ]}
    >
      {children}
    </Pressable>
  );
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  loading,
  icon,
  style,
  small,
  accessibilityHint,
}: {
  title: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
  accessibilityHint?: string;
}) {
  const { colors } = useTheme();
  const bg = {
    primary: colors.accent,
    secondary: colors.accentSoft,
    ghost: 'transparent',
    danger: colors.danger,
  }[kind];
  const fg = {
    primary: colors.onAccent,
    secondary: colors.accent,
    ghost: colors.accent,
    danger: '#FFFFFF',
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: radius.pill,
          paddingVertical: small ? 10 : 15,
          paddingHorizontal: small ? 16 : 22,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          minHeight: small ? 40 : 52,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text maxFontSizeMultiplier={1.6} style={{ color: fg, fontSize: small ? 15 : 17, fontWeight: '700' }}>
          {icon ? `${icon}  ` : ''}
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  const { colors } = useTheme();
  const c = color ?? colors.accent;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        backgroundColor: selected ? c : colors.cardAlt,
        borderWidth: 1,
        borderColor: selected ? c : colors.border,
        minHeight: 36,
        justifyContent: 'center',
      }}
    >
      <Text
        maxFontSizeMultiplier={1.6}
        style={{ color: selected ? colors.onAccent : colors.text, fontWeight: '600', fontSize: 14 }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Small colored tag, e.g. "AI-made". */
export function Tag({ label, color }: { label: string; color: string }) {
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: color,
      }}
    >
      <Text maxFontSizeMultiplier={1.5} style={{ color, fontSize: 12, fontWeight: '700' }}>
        {label}
      </Text>
    </View>
  );
}

// ---------- Progress ----------

export function ProgressBar({ value, color, height = 10 }: { value: number; color?: string; height?: number }) {
  const { colors } = useTheme();
  const [anim] = useState(() => new Animated.Value(0));
  const v = Math.max(0, Math.min(1, value));
  useEffect(() => {
    Animated.timing(anim, { toValue: v, duration: 500, useNativeDriver: false }).start();
  }, [v, anim]);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={{ height, borderRadius: height, backgroundColor: colors.cardAlt, overflow: 'hidden' }}
    >
      <Animated.View
        style={{
          height,
          borderRadius: height,
          backgroundColor: color ?? colors.accent,
          width: anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
        }}
      />
    </View>
  );
}

export function StatTile({ label, value, icon }: { label: string; value: string | number; icon?: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={{
        flex: 1,
        backgroundColor: colors.card,
        borderRadius: radius.md,
        padding: space.md,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
        gap: 2,
        minWidth: 90,
      }}
    >
      <Txt variant="caption" muted>
        {icon ? `${icon} ` : ''}
        {label}
      </Txt>
      <Txt variant="heading">{value}</Txt>
    </View>
  );
}

export function SectionTitle({ children, action }: { children: string; action?: React.ReactNode }) {
  return (
    <Row style={{ marginTop: space.sm }}>
      <Txt variant="heading" accessibilityRole="header">
        {children}
      </Txt>
      <Spacer />
      {action}
    </Row>
  );
}

export function Empty({ icon, title, body }: { icon: string; title: string; body?: string }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: space.xxl }}>
      <Txt style={{ fontSize: 40 }}>{icon}</Txt>
      <Txt variant="heading" center>
        {title}
      </Txt>
      {body ? (
        <Txt muted center>
          {body}
        </Txt>
      ) : null}
    </Card>
  );
}

/** Fades + slides children in on mount. Keeps animations simple and consistent. */
export function FadeIn({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 280, delay, useNativeDriver: true }).start();
  }, [anim, delay]);
  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function formatDuration(ms: number): string {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}
