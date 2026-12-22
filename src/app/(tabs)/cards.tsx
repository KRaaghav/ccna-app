import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { CardFan, DeckTile } from '../../components/DeckStack';
import { Mascot } from '../../components/Mascot';
import { Button, Screen, SectionHeader, SkeletonScreen, Txt } from '../../components/ui';
import { DECKS } from '../../data/decks';
import flashcards from '../../data/flashcards.json';
import { useFocusLoad } from '../../hooks/useLoad';
import { getCardStates } from '../../lib/db';
import { isDue, isLearned } from '../../lib/srs';
import { FlashDeck } from '../../lib/types';
import { enter, GUTTER, space, useTheme } from '../../theme';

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
  const nextDue = states ? flashcards.find((c) => isDue(states.get(c.id))) : undefined;

  return (
    <Screen tab title="Flashcards" subtitle={`${all.learned} of ${all.total} learned`}>
      {!states ? (
        <SkeletonScreen rows={6} />
      ) : (
        <>
          <Animated.View entering={enter(0)} style={{ marginHorizontal: -GUTTER, backgroundColor: colors.hero, padding: space.lg, gap: space.sm }}>
            {nextDue ? (
              <CardFan front={nextDue.front} color={colors.cta} />
            ) : (
              <View style={{ alignItems: 'center' }}>
                <Mascot size={130} mood="calm" />
              </View>
            )}
            <Txt variant="title1" color={colors.onHero} center>
              {all.due ? `${all.due} cards due` : 'All caught up!'}
            </Txt>
            <Txt variant="subhead" color={colors.heroMuted} center>
              {all.due ? 'Cards you miss come back soon. Cards you know come back later.' : 'Cards come back when it’s time to see them again.'}
            </Txt>
            {all.due > 0 && <Button title="Review due cards" icon="play" onPress={() => router.push('/flashcards')} />}
          </Animated.View>
          <SectionHeader title="Decks" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {DECKS.map((d, i) => {
              const s = stats(d.id);
              return (
                <DeckTile
                  key={d.id}
                  id={d.id}
                  title={d.title}
                  due={s.due}
                  learned={s.learned}
                  total={s.total}
                  color={colors.topics[i % 6]}
                  onPress={() => router.push({ pathname: '/flashcards', params: { deck: d.id } })}
                />
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}
