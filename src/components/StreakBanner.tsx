// The streak on Home: a fire that grows with it, on a dark panel so it glows.

import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { FLAME_STAGES, flameLine, flameStage } from '../lib/flame';
import { EMBER, radius, space } from '../theme';
import { Flame } from './Flame';
import { Icon, Pressy, Txt } from './ui';

export function StreakBanner({ streak, studiedToday }: { streak: number; studiedToday: boolean }) {
  const stage = flameStage(streak);
  const line = flameLine(streak, studiedToday);
  const at = FLAME_STAGES.indexOf(stage);
  return (
    <Pressy
      onPress={() => router.navigate({ pathname: '/progress', params: { view: 'rewards' } })}
      pressScale={0.985}
      accessibilityLabel={`${streak} day streak. ${stage.name}. ${line}`}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.md, borderRadius: radius.lg, backgroundColor: EMBER.panel, paddingHorizontal: space.md, paddingVertical: space.sm, overflow: 'hidden' }}
    >
      <Flame size={76} streak={streak} resting={streak > 0 && !studiedToday} sparks />
      <View style={{ flex: 1, gap: 4 }}>
        <Txt variant="title2" color={EMBER.count}>
          {streak} day streak
        </Txt>
        <Txt variant="subhead" color={EMBER.text}>
          {line}
        </Txt>
        <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}>
          {FLAME_STAGES.map((s, i) => (
            <View key={s.name} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= at ? s.colors[0] : EMBER.track }} />
          ))}
        </View>
      </View>
      <Icon name="chevronRight" size={18} color={EMBER.text} />
    </Pressy>
  );
}
