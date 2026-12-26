// Tells phone visitors to add Uplink to their Home Screen before they start.
// Safari deletes a website's saved data after about a week without a visit, and
// the Home Screen copy keeps its own data, so this matters from day one.

import React from 'react';
import { View } from 'react-native';
import { radius, space, useTheme } from '../theme';
import { Icon, Txt } from './ui';

function device(): 'ios' | 'android' | null {
  const nav = globalThis.navigator as Navigator & { standalone?: boolean };
  if (!nav || nav.standalone || globalThis.matchMedia?.('(display-mode: standalone)').matches) return null;
  if (/iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1)) return 'ios';
  return /Android/.test(nav.userAgent) ? 'android' : null;
}

/** True in a phone's browser, before Uplink is on the Home Screen. */
export const needsInstall = () => device() !== null;

export function InstallTip() {
  const { colors } = useTheme();
  const on = device();
  if (!on) return null;
  return (
    <View style={{ flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <Icon name="phone" solid size={22} color={colors.textSecondary} />
      <View style={{ flex: 1, gap: 4 }}>
        <Txt variant="headline">Add Uplink to your Home Screen first</Txt>
        <Txt variant="callout" tone="secondary">
          {on === 'ios'
            ? 'In Safari, tap the Share button, then “Add to Home Screen”. Always open Uplink from that icon. Safari can delete a website’s saved progress after a week without a visit, and the icon keeps yours safe.'
            : 'Open the browser menu, then tap “Install app” or “Add to Home screen”. It opens like an app and works offline.'}
        </Txt>
      </View>
    </View>
  );
}
