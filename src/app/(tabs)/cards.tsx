import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { CardFan, DeckTile } from '../../components/DeckStack';
import { HowItWorks } from '../../components/HowItWorks';
import { Mascot } from '../../components/Mascot';
import { Button, Screen, SectionHeader, SkeletonScreen, Txt } from '../../components/ui';
import { DECKS } from '../../data/decks';
import flashcards from '../../data/flashcards.json';
import { useFocusLoad } from '../../hooks/useLoad';
import { mistakeCards, MISTAKES } from '../../lib/cardDeck';
import { getCardStates, getMistakeIds, getQuestions } from '../../lib/db';
import { isLearned, SESSION, sortCards } from '../../lib/srs';
import { FlashDeck } from '../../lib/types';
import { enter, GUTTER, space, useTheme } from '../../theme';

export default function Cards() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data } = useFocusLoad(async () => {
    const [cardStates, ids] = await Promise.all([getCardStates(db), getMistakeIds(db)]);
    return { states: cardStates, mine: ids.length ? mistakeCards(await getQuestions(db, { ids })) : [] };
  });
  const states = data?.states;
  const mine = data?.mine ?? [];
  const mineSorted = states ? sortCards(mine, states) : undefined;

  const stats = (deck?: FlashDeck) => {
    const cards = flashcards.filter((c) => !deck || c.deck === deck);
    return {
      total: cards.length,
      due: states ? sortCards(cards, states).review.length : 0,
      fresh: states ? sortCards(cards, states).fresh.length : 0,
      learned: states ? cards.filter((c) => isLearned(states.get(c.id))).length : 0,
    };
  };
  const all = stats();
  const sorted = states ? sortCards(flashcards, states) : undefined;
  const nextDue = sorted?.review[0] ?? sorted?.fresh[0];
  const newToday = Math.min(all.fresh, SESSION.fresh);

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
              {all.due ? `${all.due} card${all.due === 1 ? '' : 's'} to review` : newToday ? `${newToday} new cards` : 'You’re up to date'}
            </Txt>
            <Txt variant="subhead" color={colors.heroMuted} center>
              {nextDue ? 'Cards you miss come back soon. Cards you know come back later.' : 'Cards come back when it’s time to see them again.'}
            </Txt>
            {nextDue && <Button title={all.due ? 'Review cards' : 'Learn new cards'} icon="play" onPress={() => router.push('/flashcards')} />}
          </Animated.View>
          <HowItWorks
            title="How cards are scheduled"
            points={[
              'Say you know a card and it comes back after a day, then about a week, then longer each time.',
              'Say you don’t and it comes back soon.',
              'Know it twice in a row and it counts as learned. You’ll still see it now and then, so it sticks.',
            ]}
          />
          <SectionHeader title="Your mistakes" body="Made for you from questions you got wrong. Get the question right in a quiz and its card goes away." />
          {mine.length ? (
            <View style={{ flexDirection: 'row' }}>
              <DeckTile
                id={MISTAKES}
                title="Questions you missed"
                wide
                due={mineSorted?.review.length ?? 0}
                fresh={mineSorted?.fresh.length ?? 0}
                learned={states ? mine.filter((c) => isLearned(states.get(c.id))).length : 0}
                total={mine.length}
                color={colors.cta}
                onPress={() => router.push({ pathname: '/flashcards', params: { deck: MISTAKES } })}
              />
            </View>
          ) : (
            <Txt variant="callout" tone="secondary">
              Nothing here yet. Miss a question in any quiz and it turns up here as a card.
            </Txt>
          )}
          <SectionHeader title="Decks" body="Study one subject at a time." />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {DECKS.map((d, i) => {
              const s = stats(d.id);
              return (
                <DeckTile
                  key={d.id}
                  id={d.id}
                  title={d.title}
                  due={s.due}
                  fresh={s.fresh}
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
