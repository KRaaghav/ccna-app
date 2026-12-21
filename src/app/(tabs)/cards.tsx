import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button, Card, CardButton, Icon, IconBadge, IconName, ProgressBar, Screen, SectionHeader, SkeletonScreen, Txt } from '../../components/ui';
import { DECKS } from '../../data/decks';
import flashcards from '../../data/flashcards.json';
import { useFocusLoad } from '../../hooks/useLoad';
import { getCardStates } from '../../lib/db';
import { isDue, isLearned } from '../../lib/srs';
import { FlashDeck } from '../../lib/types';
import { enter, space, useTheme } from '../../theme';

const DECK_ICONS: Record<FlashDeck, IconName> = {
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
};

export default function Cards() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data: states } = useFocusLoad(() => getCardStates(db));

  const stats = (deck?: FlashDeck) => {
    const cards = flashcards.filter((c) => !deck || c.deck === deck);
    return {
      total: cards.length,
      due: states ? cards.filter((c) => isDue(states.get(c.id))).length : 0,
      learned: states ? cards.filter((c) => isLearned(states.get(c.id))).length : 0,
    };
  };
  const all = stats();

  return (
    <Screen tab title="Flashcards" subtitle={`${all.learned} OF ${all.total} LEARNED`}>
      {!states ? (
        <SkeletonScreen rows={6} />
      ) : (
        <>
          <Animated.View entering={enter(0)}>
            <Card style={{ gap: space.sm, padding: space.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <Icon name="cards" solid color={colors.accent} />
                <Txt variant="title3" style={{ flex: 1 }}>
                  {all.due ? `${all.due} cards due` : 'All caught up!'}
                </Txt>
              </View>
              <Txt variant="footnote" tone="secondary">
                Spaced repetition: cards you know come back less often, and cards you miss come back soon.
              </Txt>
              <Button title={all.due ? 'Review due cards' : 'Nothing due right now'} icon="play" disabled={!all.due} onPress={() => router.push('/flashcards')} />
            </Card>
          </Animated.View>
          <SectionHeader title="Decks" />
          {DECKS.map((d, i) => {
            const s = stats(d.id);
            return (
              <Animated.View key={d.id} entering={enter(i + 1)}>
                <CardButton
                  onPress={() => router.push({ pathname: '/flashcards', params: { deck: d.id } })}
                  accessibilityLabel={`${d.title}. ${s.due} due. ${s.learned} of ${s.total} learned.`}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                    <IconBadge name={DECK_ICONS[d.id]} color={colors.topics[i % 6]} />
                    <View style={{ flex: 1 }}>
                      <Txt variant="headline">{d.title}</Txt>
                      <Txt variant="footnote" tone="secondary">
                        {s.due} due · {s.learned}/{s.total} learned
                      </Txt>
                    </View>
                    <Icon name="chevronRight" size={18} color={colors.textTertiary} />
                  </View>
                  <ProgressBar value={s.total ? s.learned / s.total : 0} height={6} color={colors.topics[i % 6]} label={`${d.title} learned`} />
                </CardButton>
              </Animated.View>
            );
          })}
        </>
      )}
    </Screen>
  );
}
