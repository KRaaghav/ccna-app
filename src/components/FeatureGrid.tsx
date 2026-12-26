// The main ways to study, all in one place: a color, an icon, a name and where you're up to.

import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { inkOnSmall, shade, space } from '../theme';
import { CardButton, Icon, IconName, Txt } from './ui';

export interface Feature {
  title: string;
  /** Where you're up to, or what's inside when you haven't started. */
  status: string;
  icon: IconName;
  /** Matches the tab it opens, when there is one. */
  color: string;
  go: () => void;
}

export function FeatureGrid({ items }: { items: Feature[] }) {
  const { width } = useWindowDimensions();
  const across = width >= 700 ? 3 : 2;
  const rows = Array.from({ length: Math.ceil(items.length / across) }, (_, r) => items.slice(r * across, (r + 1) * across));
  return (
    <View style={{ gap: space.sm }}>
      {rows.map((row) => (
        <View key={row[0].title} style={{ flexDirection: 'row', gap: space.sm }}>
          {row.map((f) => {
            const color = f.color;
            const ink = inkOnSmall(color);
            return (
            <CardButton key={f.title} onPress={f.go} accessibilityLabel={`${f.title}. ${f.status}`} style={{ flex: 1, gap: space.sm, padding: width < 350 ? space.sm : space.md, overflow: 'hidden', backgroundColor: color, borderWidth: 0, borderBottomWidth: 5, borderColor: shade(color) }}>
              <View style={{ position: 'absolute', right: -14, top: -12, opacity: 0.16 }} pointerEvents="none">
                <Icon name={f.icon} solid size={104} color={ink} />
              </View>
              <Icon name={f.icon} solid size={30} color={ink} />
              <View style={{ gap: 2 }}>
                <Txt variant="title3" color={ink}>{f.title}</Txt>
                <Txt variant="footnote" weight="600" color={ink}>
                  {f.status}
                </Txt>
              </View>
            </CardButton>
            );
          })}
        </View>
      ))}
    </View>
  );
}
