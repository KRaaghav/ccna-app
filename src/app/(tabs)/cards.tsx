import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { Button, PressableCard, ProgressBar, Row, Screen, Txt } from '../../components/legacy';
import flashcards from '../../data/flashcards.json';
import { useFocusLoad } from '../../hooks/useLoad';
import { useTheme } from '../../hooks/useTheme';
import { getCardStates } from '../../lib/db';
import { isDue, isLearned } from '../../lib/srs';
import { DECKS } from '../../data/decks';
import { FlashDeck } from '../../lib/types';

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
    <Screen>
      <Txt variant="title" accessibilityRole="header">
        Flashcards
      </Txt>
      <Txt muted>
        Spaced repetition: cards you know come back less often, ones you miss come back soon.
      </Txt>
      <Button
        title={all.due ? `Review all due (${all.due})` : 'All caught up! 🎉'}
        disabled={!all.due}
        onPress={() => router.push('/flashcards')}
      />
      {DECKS.map((d) => {
        const s = stats(d.id);
        return (
          <PressableCard
            key={d.id}
            onPress={() => router.push({ pathname: '/flashcards', params: { deck: d.id } })}
            accessibilityLabel={`${d.title}. ${s.due} due, ${s.learned} of ${s.total} learned`}
          >
            <Row>
              <Txt style={{ fontSize: 26 }}>{d.icon}</Txt>
              <View style={{ flex: 1 }}>
                <Txt variant="label">{d.title}</Txt>
                <Txt variant="caption" muted>
                  {s.due} due • {s.learned}/{s.total} learned
                </Txt>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Row>
            <ProgressBar value={s.total ? s.learned / s.total : 0} height={6} />
          </PressableCard>
        );
      })}
    </Screen>
  );
}
