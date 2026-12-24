// Draws the app's questions ("Start mock exam B?") on the web, where there are
// no system alerts. Escape or a click outside picks the cancel button.

import React, { useEffect, useState } from 'react';
import { AlertButton, Modal, Platform, Pressable, View } from 'react-native';
import { Dialog, onDialog } from '../lib/alert';
import { radius, space, useTheme } from '../theme';
import { Button, Txt } from './ui';

export function DialogHost() {
  const { colors } = useTheme();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  useEffect(() => (Platform.OS === 'web' ? onDialog(setDialog) : undefined), []);
  if (!dialog) return null;
  const answer = (b?: AlertButton) => {
    setDialog(null);
    b?.onPress?.();
  };
  const cancel = dialog.buttons.find((b) => b.style === 'cancel');
  const dismiss = () => answer(cancel ?? (dialog.buttons.length === 1 ? dialog.buttons[0] : undefined));
  return (
    <Modal transparent visible animationType="fade" onRequestClose={dismiss}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg }}>
        <Pressable accessible={false} tabIndex={-1} onPress={dismiss} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(8,14,28,0.6)' }} />
        <View role="alertdialog" aria-label={dialog.title} style={{ width: '100%', maxWidth: 420, gap: space.md, padding: space.lg, borderRadius: radius.lg, borderTopWidth: 8, borderTopColor: colors.cta, backgroundColor: colors.surface }}>
          <View style={{ gap: space.xs }}>
            <Txt variant="title2">{dialog.title}</Txt>
            {dialog.message ? (
              <Txt variant="callout" tone="secondary">
                {dialog.message}
              </Txt>
            ) : null}
          </View>
          <View style={{ gap: space.xs }}>
            {[...dialog.buttons].sort((a, b) => Number(a.style === 'cancel') - Number(b.style === 'cancel')).map((b) => (
              <Button key={b.text} title={b.text ?? 'OK'} kind={b.style === 'cancel' && dialog.buttons.length > 1 ? 'secondary' : 'primary'} onPress={() => answer(b)} />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
