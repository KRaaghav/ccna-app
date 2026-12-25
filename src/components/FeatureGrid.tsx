// The main ways to study, all in one place: an icon, a name and where you're up to.

import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { radius, space, useTheme } from '../theme';
import { CardButton, Icon, IconName, Txt } from './ui';

export interface Feature {
  title: string;
  /** Where you're up to, or what's inside when you haven't started. */
  status: string;
  icon: IconName;
  go: () => void;
}

export function FeatureGrid({ items }: { items: Feature[] }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const across = width >= 700 ? 3 : 2;
  const rows = Array.from({ length: Math.ceil(items.length / across) }, (_, r) => items.slice(r * across, (r + 1) * across));
  return (
    <View style={{ gap: space.sm }}>
      {rows.map((row) => (
        <View key={row[0].title} style={{ flexDirection: 'row', gap: space.sm }}>
          {row.map((f) => (
            <CardButton key={f.title} onPress={f.go} accessibilityLabel={`${f.title}. ${f.status}`} style={{ flex: 1, gap: space.sm, padding: width < 350 ? space.sm : space.md }}>
              <View style={{ width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSoft }}>
                <Icon name={f.icon} solid size={23} color={colors.accent} />
              </View>
              <View style={{ gap: 2 }}>
                <Txt variant="headline">{f.title}</Txt>
                <Txt variant="footnote" tone="secondary">
                  {f.status}
                </Txt>
              </View>
            </CardButton>
          ))}
        </View>
      ))}
    </View>
  );
}
