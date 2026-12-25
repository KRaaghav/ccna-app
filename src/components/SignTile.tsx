// A tile that starts something: icon, a number when there is one, and a label.

import React from 'react';
import { View } from 'react-native';
import { space } from '../theme';
import { CardButton, Icon, IconName, Txt } from './ui';

export function SignTile({ icon, title, body, count, color, onPress }: { icon: IconName; title: string; body: string; count?: number; color: string; onPress: () => void }) {
  return (
    <CardButton onPress={onPress} accessibilityLabel={`${title}. ${body}`} style={{ flexBasis: '47%', flexGrow: 1, minHeight: 116, gap: space.xs }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Icon name={icon} solid size={26} color={color} />
        {count ? (
          <Txt variant="title2" maxFontSizeMultiplier={1.2} style={{ fontVariant: ['tabular-nums'] }}>
            {count}
          </Txt>
        ) : null}
      </View>
      <Txt variant="headline">{title}</Txt>
      <Txt variant="footnote" tone="secondary">
        {body}
      </Txt>
    </CardButton>
  );
}
