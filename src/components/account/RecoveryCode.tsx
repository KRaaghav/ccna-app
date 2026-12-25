import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { View } from 'react-native';
import { fontFamilyMono, radius, space, useTheme } from '../../theme';
import { Button, Txt } from '../ui';

/** Shows a new recovery code once, before moving on. */
export function RecoveryCode({ code, onDone, done }: { code: string; onDone: () => void; done: string }) {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);
  return (
    <View style={{ gap: space.md }}>
      <View style={{ gap: space.xs }}>
        <Txt variant="title1" accessibilityRole="header">
          Save your recovery code
        </Txt>
        <Txt variant="callout" tone="secondary">
          If you forget your password, this code is the only way back in. We can’t email you a new one, because your account exists only on this device.
        </Txt>
      </View>
      <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surface, padding: space.lg }}>
        <Txt selectable center weight="700" accessibilityLabel={`Recovery code ${[...code].join(' ')}`} style={{ fontFamily: fontFamilyMono, fontSize: 22, lineHeight: 30 }} maxFontSizeMultiplier={1.3}>
          {code}
        </Txt>
      </View>
      <Button
        kind="secondary"
        title={copied ? 'Copied' : 'Copy code'}
        icon={copied ? 'check' : 'document'}
        onPress={async () => {
          await Clipboard.setStringAsync(code).then(() => setCopied(true)).catch(() => {});
        }}
      />
      <Button title={done} onPress={onDone} />
    </View>
  );
}
