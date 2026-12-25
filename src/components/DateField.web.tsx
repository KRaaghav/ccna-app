// The browser's own date and time picker. The phone picker doesn't exist on the web.

import React, { createElement } from 'react';
import { font, radius, useTheme } from '../theme';

const two = (n: number) => String(n).padStart(2, '0');
const day = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

export function DateField({ value, onChange, mode = 'date', minimumDate, label }: { value: Date; onChange: (d: Date) => void; mode?: 'date' | 'time'; minimumDate?: Date; label: string }) {
  const { isDark, colors } = useTheme();
  return createElement('input', {
    type: mode,
    'aria-label': label,
    value: mode === 'date' ? day(value) : `${two(value.getHours())}:${two(value.getMinutes())}`,
    min: mode === 'date' && minimumDate ? day(minimumDate) : undefined,
    required: true,
    onChange: (e: { target: { value: string; validity: { valid: boolean } } }) => {
      const parts = e.target.value.split(/[-:]/).map(Number);
      // Half-typed and past dates are ignored until they make sense.
      if (!e.target.value || !e.target.validity.valid || parts.some(Number.isNaN)) return;
      onChange(mode === 'date' ? new Date(parts[0], parts[1] - 1, parts[2], 12) : new Date(2000, 0, 1, parts[0], parts[1]));
    },
    style: { font: `16px ${font.semibold}`, color: colors.text, backgroundColor: colors.surface, border: `1px solid ${colors.textTertiary}`, borderRadius: radius.md, padding: '0 10px', height: 44, colorScheme: isDark ? 'dark' : 'light' },
  });
}
