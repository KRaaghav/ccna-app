// A keypad for addresses, so subnet answers don't need the phone's keyboard.

import React from 'react';
import { View } from 'react-native';
import { shade, useTheme } from '../theme';
import { Icon, Pressy, Txt } from './ui';

export type KeypadKind = 'ipv4' | 'cidr' | 'ipv6';

const DEL = 'delete';
const ROWS: Record<KeypadKind, string[][]> = {
  ipv4: [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['.', '0', DEL]],
  cidr: [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['.', '0', '/', DEL]],
  ipv6: [['0', '1', '2', '3', '4', '5'], ['6', '7', '8', '9', 'a', 'b'], ['c', 'd', 'e', 'f', ':', DEL]],
};
const SPOKEN: Record<string, string> = { '.': 'Dot', '/': 'Slash', ':': 'Colon', [DEL]: 'Delete' };

export function Keypad({ kind, value, onChange }: { kind: KeypadKind; value: string; onChange: (v: string) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {ROWS[kind].map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 6 }}>
          {row.map((k) => {
            const face = k === DEL ? colors.surfaceMuted : colors.surface;
            return (
              <Pressy
                key={k}
                haptic="light"
                pressScale={0.96}
                sink={2}
                hitSlop={2}
                accessibilityLabel={SPOKEN[k] ?? k}
                accessibilityHint={k === DEL ? 'Hold to clear' : undefined}
                onPress={() => onChange(k === DEL ? value.slice(0, -1) : value + k)}
                onLongPress={k === DEL ? () => onChange('') : undefined}
                style={{ flex: 1, minHeight: 46, alignItems: 'center', borderRadius: 10, backgroundColor: face, borderWidth: 2, borderBottomWidth: 4, borderColor: k === DEL ? shade(colors.border, 0.08) : colors.border }}
              >
                {k === DEL ? (
                  <Icon name="backspace" solid size={26} color={colors.text} />
                ) : (
                  <Txt variant="title3" maxFontSizeMultiplier={1.2}>
                    {k}
                  </Txt>
                )}
              </Pressy>
            );
          })}
        </View>
      ))}
    </View>
  );
}
