// "How this works": a plain explanation, folded away until you want it.

import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { space, useTheme } from '../theme';
import { Icon, Pressy, Txt } from './ui';

export function HowItWorks({ points, title = 'How this works', ink }: { points: string[]; title?: string; /** Text color, on a colored band. */ ink?: string }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const c = ink ?? colors.textSecondary;
  return (
    <View>
      <Pressy onPress={() => setOpen(!open)} pressScale={0.99} accessibilityLabel={title} accessibilityState={{ expanded: open }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 6 }}>
        <Icon name="question" solid size={20} color={c} />
        <Txt variant="subhead" weight="700" color={c}>
          {title}
        </Txt>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={16} color={c} />
      </Pressy>
      {open && (
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: space.xs, paddingBottom: space.xs }}>
          {points.map((p) => (
            <View key={p} style={{ flexDirection: 'row', gap: space.xs }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 8, marginHorizontal: 7, backgroundColor: c }} />
              <Txt variant="callout" color={ink ?? colors.text} style={{ flex: 1 }}>
                {p}
              </Txt>
            </View>
          ))}
        </Animated.View>
      )}
    </View>
  );
}
