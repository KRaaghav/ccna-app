// Chips, segmented control, tags and switches.

import React from 'react';
import { Switch, View } from 'react-native';
import { useHaptics } from '../../hooks/useHaptics';
import { radius, space, useTheme } from '../../theme';
import { Icon, IconName } from './Icon';
import { Pressy } from './Pressy';
import { Txt } from './Text';

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName }) {
  const { colors } = useTheme();
  return (
    <Pressy
      onPress={onPress}
      haptic="selection"
      disabled={!onPress}
      pressScale={0.95}
      accessibilityLabel={label}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ selected: !!selected }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: space.sm + 2,
        borderRadius: radius.pill,
        backgroundColor: selected ? colors.accent : colors.surfaceMuted,
        minHeight: 40,
      }}
    >
      {icon && <Icon name={icon} size={16} color={selected ? colors.onAccent : colors.textSecondary} />}
      <Txt variant="subhead" weight="600" color={selected ? colors.onAccent : colors.text} maxFontSizeMultiplier={1.6}>
        {label}
      </Txt>
    </Pressy>
  );
}

/** iOS-style segmented control. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 3, gap: 3 }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressy
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            haptic="selection"
            pressScale={0.96}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            style={{
              flex: 1,
              minHeight: 38,
              borderRadius: radius.sm + 1,
              alignItems: 'center',
              backgroundColor: selected ? colors.surface : 'transparent',
              borderWidth: 2,
              borderColor: selected ? colors.accent : 'transparent',
            }}
          >
            <Txt variant="subhead" weight={selected ? '700' : '600'} maxFontSizeMultiplier={1.5} center>
              {o.label}
            </Txt>
          </Pressy>
        );
      })}
    </View>
  );
}

/** Small label. The color tints the background and the dot/icon; text stays in a text color for contrast. */
export function Tag({ label, color, icon }: { label: string; color: string; icon?: IconName }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
        paddingHorizontal: space.xs,
        paddingVertical: 3,
        borderRadius: radius.pill,
        backgroundColor: color + '1F',
      }}
    >
      {icon ? <Icon name={icon} size={13} color={color} /> : <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />}
      <Txt variant="caption" weight="600" color={colors.text} maxFontSizeMultiplier={1.5}>
        {label}
      </Txt>
    </View>
  );
}

/** Switch with the selection haptic and accent tint. */
export function Toggle({ value, onValueChange, label }: { value: boolean; onValueChange: (v: boolean) => void; label: string }) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  return (
    <Switch
      value={value}
      onValueChange={(v) => {
        haptics.select();
        onValueChange(v);
      }}
      trackColor={{ true: colors.accent, false: colors.border }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={colors.border}
      accessibilityLabel={label}
    />
  );
}
