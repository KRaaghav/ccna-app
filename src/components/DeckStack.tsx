// Flashcard decks drawn as real stacks of cards.

import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion, ZoomIn } from 'react-native-reanimated';
import type { DeckId } from '../lib/cardDeck';
import { inkOn, radius, shade, space, useTheme } from '../theme';
import { Icon, IconName, Pressy, ProgressBar, Txt } from './ui';

export const DECK_ICONS: Record<DeckId, IconName> = {
  subnetting: 'calculator',
  ipv6: 'globe',
  ports: 'server',
  osi: 'grid',
  switching: 'swap',
  routing: 'map',
  ad: 'list',
  services: 'database',
  security: 'shield',
  wireless: 'wifi',
  automation: 'code',
  commands: 'terminal',
  config: 'wrench',
  acronyms: 'book',
  terms: 'document',
  mistakes: 'refresh',
};

/** A deck: a taller pile the more cards are due. */
export function DeckTile({ id, title, due, fresh, learned, total, color, wide = false, onPress }: { id: DeckId; title: string; due: number; fresh: number; learned: number; total: number; color: string; wide?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const layers = due + fresh === 0 ? 0 : due + fresh < 8 ? 1 : 2;
  const ink = inkOn(color);
  return (
    <Pressy onPress={onPress} sink={3} accessibilityLabel={`${title}. ${due} due, ${fresh} new. ${learned} of ${total} learned.`} style={{ flexBasis: '46%', flexGrow: 1, maxWidth: wide ? '100%' : '49%', paddingTop: 12, justifyContent: 'flex-start' }}>
      {Array.from({ length: layers }, (_, i) => (
        <View key={i} style={{ position: 'absolute', top: 12 - (i + 1) * 6, left: (i + 1) * 7, right: (i + 1) * 7, height: 40, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, zIndex: -i - 1 }} />
      ))}
      <View style={{ flex: 1, borderRadius: radius.md + 2, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 2, borderBottomWidth: 5, borderColor: colors.border }}>
        <View style={{ height: 62, backgroundColor: color, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.sm }}>
          <Icon name={DECK_ICONS[id]} solid size={30} color={ink} />
          {due + fresh > 0 ? (
            <Txt variant="headline" weight="800" color={ink} maxFontSizeMultiplier={1.2} style={{ fontVariant: ['tabular-nums'] }}>
              {due ? `${due} due` : `${fresh} new`}
            </Txt>
          ) : (
            <Icon name="check" solid size={24} color={ink} />
          )}
        </View>
        <View style={{ flex: 1, padding: space.sm, gap: space.xs, justifyContent: 'space-between' }}>
          <Txt variant={width < 350 ? 'subhead' : 'headline'} weight="700">
            {title}
          </Txt>
          <View style={{ gap: 5 }}>
            <Txt variant="caption" tone="secondary">
              {learned} of {total} learned
            </Txt>
            <ProgressBar value={total ? learned / total : 0} height={6} color={color} label={`${title} learned`} />
          </View>
        </View>
      </View>
    </Pressy>
  );
}

/** Three cards fanned out, with the next one due on top. */
export function CardFan({ front, color }: { front: string; color: string }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const card = { position: 'absolute' as const, width: 210, height: 138, borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 6 };
  return (
    <View style={{ height: 176, alignItems: 'center', justifyContent: 'center' }} accessible={false}>
      {[
        { r: '-9deg', x: -34, c: colors.topics[1] },
        { r: '8deg', x: 34, c: colors.topics[2] },
      ].map((b, i) => (
        <Animated.View key={i} entering={reduce ? undefined : ZoomIn.delay(80 + i * 90).springify().damping(14)} style={{ position: 'absolute' }}>
          <View style={{ width: 210, height: 138, borderRadius: radius.lg, backgroundColor: b.c, borderBottomWidth: 6, borderBottomColor: shade(b.c), transform: [{ translateX: b.x }, { rotate: b.r }] }} />
        </Animated.View>
      ))}
      <View style={[card, { backgroundColor: colors.surface, borderColor: color, alignItems: 'center', justifyContent: 'center', padding: space.md }]}>
        <Txt variant="title2" center numberOfLines={3} maxFontSizeMultiplier={1.1}>
          {front}
        </Txt>
      </View>
    </View>
  );
}
