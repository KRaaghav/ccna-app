// The two places to rest: the Quiet car and Pip's locker, side by side.

import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { nextUnlock, outfitFrom } from '../lib/locker';
import { radius, space, useTheme } from '../theme';
import { Mascot } from './Mascot';
import { PipStage } from './PipStage';
import { NightScene } from './quiet/NightScene';
import { Pressy, Txt } from './ui';

const ART = 132;

function Tile({ title, body, onPress, children }: { title: string; body: string; onPress: () => void; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <Pressy
      onPress={onPress}
      pressScale={0.98}
      accessibilityLabel={`${title}. ${body}`}
      style={{ flex: 1, justifyContent: 'flex-start', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' }}
    >
      <View style={{ height: ART, overflow: 'hidden' }}>{children}</View>
      <View style={{ padding: space.sm, gap: 2 }}>
        <Txt variant="headline">{title}</Txt>
        <Txt variant="footnote" tone="secondary">
          {body}
        </Txt>
      </View>
    </Pressy>
  );
}

export function BreakTiles({ outfit, next }: { outfit: ReturnType<typeof outfitFrom>; next: ReturnType<typeof nextUnlock> }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      <Tile title="Quiet car" body="Breathe, light lanterns or just look out the window" onPress={() => router.push('/quiet')}>
        <NightScene />
        <View style={{ position: 'absolute', left: space.sm, bottom: 0 }}>
          <Mascot size={58} mood="sleep" />
        </View>
      </Tile>
      <Tile title="Pip’s locker" body={next ? `${next.how} to earn the ${next.title.toLowerCase()}` : 'You’ve earned everything. Try a new look.'} onPress={() => router.push('/locker')}>
        <PipStage outfit={outfit} height={ART} />
      </Tile>
    </View>
  );
}
