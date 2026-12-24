// The way into the Quiet car from Home: a slice of the night outside.

import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { GUTTER, space } from '../../theme';
import { Mascot } from '../Mascot';
import { Pressy, Txt } from '../ui';
import { NightScene, QUIET } from './NightScene';

export function QuietPanel() {
  return (
    <Pressy
      onPress={() => router.push('/quiet')}
      pressScale={0.99}
      accessibilityLabel="Quiet car. A calm place to rest between study sessions."
      style={{ marginHorizontal: -GUTTER, minHeight: 232, overflow: 'hidden', justifyContent: 'space-between' }}
    >
      <NightScene starsFrom={0.62} />
      <View style={{ padding: space.lg, paddingRight: 140, gap: 2 }}>
        <Txt variant="title1" color={QUIET.mist}>
          Quiet car
        </Txt>
        <Txt variant="callout" color={QUIET.mist}>
          Tired? Breathe with the moon, light some lanterns, or just look out the window.
        </Txt>
      </View>
      <View style={{ paddingLeft: space.lg }}>
        <Mascot size={76} mood="sleep" />
      </View>
    </Pressy>
  );
}
