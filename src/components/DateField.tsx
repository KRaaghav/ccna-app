// Date or time picker that looks right on both platforms: a compact inline
// picker on iOS, a button that opens the system dialog on Android.

import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Platform } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './ui';

export function DateField({
  value,
  onChange,
  mode = 'date',
  minimumDate,
  label,
}: {
  value: Date;
  onChange: (d: Date) => void;
  mode?: 'date' | 'time';
  minimumDate?: Date;
  label: string;
}) {
  const { isDark, colors } = useTheme();
  const [open, setOpen] = useState(false);
  if (Platform.OS === 'ios') {
    return (
      <DateTimePicker
        value={value}
        mode={mode}
        display="compact"
        minimumDate={minimumDate}
        themeVariant={isDark ? 'dark' : 'light'}
        accentColor={colors.accent}
        accessibilityLabel={label}
        onValueChange={(_, d) => onChange(d)}
      />
    );
  }
  const text = mode === 'date' ? value.toLocaleDateString() : value.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return (
    <>
      <Button size="md" full={false} kind="secondary" title={text} onPress={() => setOpen(true)} accessibilityHint={label} />
      {open && (
        <DateTimePicker
          value={value}
          mode={mode}
          minimumDate={minimumDate}
          onValueChange={(_, d) => {
            setOpen(false);
            onChange(d);
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </>
  );
}
