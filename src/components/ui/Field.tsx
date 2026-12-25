// Labeled text field, with an optional show button for passwords and a message
// underneath when something needs fixing.

import React, { useState } from 'react';
import { TextInput, TextInputProps, View } from 'react-native';
import { radius, space, TOUCH, type, useTheme } from '../../theme';
import { Pressy } from './Pressy';
import { Txt } from './Text';

export function Field({ label, hint, error, secret, ...input }: TextInputProps & { label: string; hint?: string; error?: string | null; secret?: boolean }) {
  const { colors } = useTheme();
  const [shown, setShown] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="subhead" weight="600">
        {label}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: focused || error ? 2 : 1, margin: focused || error ? 0 : 1, borderColor: error ? colors.danger : focused ? colors.accent : colors.textTertiary }}>
        <TextInput
          {...input}
          secureTextEntry={secret && !shown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholderTextColor={colors.textTertiary}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          style={[type.body, { lineHeight: undefined, flex: 1, minWidth: 0, minHeight: TOUCH + 4, paddingHorizontal: space.sm, color: colors.text, outlineWidth: 0 }]}
        />
        {secret && (
          <Pressy onPress={() => setShown(!shown)} accessibilityLabel={shown ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} style={{ paddingHorizontal: space.sm }}>
            <Txt variant="subhead" weight="600" tone="accent">
              {shown ? 'Hide' : 'Show'}
            </Txt>
          </Pressy>
        )}
      </View>
      {error ? (
        <Txt variant="footnote" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Txt>
      ) : hint ? (
        <Txt variant="footnote" tone="secondary">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}
