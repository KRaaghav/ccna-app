// A solid station-sign tile: big icon, a number when there is one, and a label.

import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { inkOn, radius, shade, space } from '../theme';
import { Icon, IconName, Pressy, Txt } from './ui';

export function SignTile({ icon, title, body, count, color, onPress }: { icon: IconName; title: string; body: string; count?: number; color: string; onPress: () => void }) {
  const ink = inkOn(color);
  const { width } = useWindowDimensions();
  return (
    <Pressy
      onPress={onPress}
      haptic="medium"
      pressScale={0.98}
      sink={3}
      accessibilityLabel={`${title}. ${body}`}
      style={{ flexBasis: '47%', flexGrow: 1, minHeight: 132, justifyContent: 'space-between', gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: color, borderBottomWidth: 5, borderBottomColor: shade(color) }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Icon name={icon} solid size={32} color={ink} />
        {count ? (
          <Txt variant="title1" color={ink} maxFontSizeMultiplier={1.2} style={{ fontVariant: ['tabular-nums'] }}>
            {count}
          </Txt>
        ) : null}
      </View>
      <View>
        <Txt variant={width < 350 ? 'headline' : 'title3'} weight="800" color={ink}>
          {title}
        </Txt>
        <Txt variant="footnote" weight="600" color={ink}>
          {body}
        </Txt>
      </View>
    </Pressy>
  );
}
