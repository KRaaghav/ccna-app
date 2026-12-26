// Flashcard decks drawn as real stacks of cards.

import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import Animated, { useReducedMotion, ZoomIn } from 'react-native-reanimated';
import type { DeckId } from '../lib/cardDeck';
import { radius, shade, space, useTheme } from '../theme';
import { IconBadge, IconName, ListGroup, useRowColor, Pressy, ProgressBar, SectionHeader, Txt } from './ui';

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

interface DeckRow {
  id: DeckId;
  title: string;
  note?: string;
  due: number;
  fresh: number;
  learned: number;
  total: number;
}

function DeckIcon({ id, on }: { id: DeckId; on: boolean }) {
  const { colors } = useTheme();
  const tint = useRowColor();
  return <IconBadge name={DECK_ICONS[id]} color={on ? tint : colors.textTertiary} size={34} />;
}

/** A group of decks, one per row: how much is learned, and what's waiting. */
export function DeckRows({ title, rows, hue }: { title: string; rows: DeckRow[]; hue: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: space.sm }}>
      <SectionHeader title={title} />
      <ListGroup inset={62} hue={hue}>
        {rows.map((d) => (
          <Pressy
            key={d.id}
            onPress={() => router.push({ pathname: '/flashcards', params: { deck: d.id } })}
            disabled={!d.total}
            pressScale={0.99}
            hitSlop={0}
            accessibilityLabel={`${d.title}. ${d.due} due, ${d.fresh} new. ${d.learned} of ${d.total} learned.${d.note ? ` ${d.note}.` : ''}`}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm, minHeight: 56 }}
          >
            <DeckIcon id={d.id} on={d.total > 0} />
            <View style={{ flex: 1, gap: 5 }}>
              <Txt variant="headline">{d.title}</Txt>
              {d.note && (
                <Txt variant="footnote" tone="secondary">
                  {d.note}
                </Txt>
              )}
              {d.learned > 0 && <ProgressBar value={d.learned / d.total} height={5} color={colors.success} label={`${d.title} learned`} />}
            </View>
            {d.total > 0 && (
              <View style={{ alignItems: 'flex-end', minWidth: 62 }}>
                <Txt variant="subhead" weight="700" tone={d.due ? 'accent' : 'secondary'}>
                  {d.due ? `${d.due} due` : d.fresh ? `${d.fresh} new` : 'Up to date'}
                </Txt>
                {d.learned > 0 && (
                  <Txt variant="caption" tone="secondary">
                    {d.learned} of {d.total} learned
                  </Txt>
                )}
              </View>
            )}
          </Pressy>
        ))}
      </ListGroup>
    </View>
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
