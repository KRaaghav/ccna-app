// One study topic: key points, then a quick check, related flashcards and labs.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button, ListGroup, ListRow, Screen, SectionHeader, Txt } from '../../components/ui';
import { topicById } from '../../data/blueprint';
import { DECKS } from '../../data/decks';
import { LABS } from '../../data/labs';
import { useFocusLoad } from '../../hooks/useLoad';
import { getBestByRef, getRides } from '../../lib/db';
import { QUICK_CHECK } from '../../lib/quizSession';
import { splitPoint } from '../../lib/ride';
import { enter, space, topicColor, useTheme } from '../../theme';

export default function TopicScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const topic = topicById(id);
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data } = useFocusLoad(async () => ({ best: (await getBestByRef(db, 'quick'))[id] as number | undefined, ridden: (await getRides(db)).has(id) }));
  const best = data?.best;
  if (!topic) return null;
  const color = topicColor(colors, topic.section);
  const deck = topic.deck ? DECKS.find((d) => d.id === topic.deck) : undefined;
  const labs = LABS.filter((l) => topic.labs?.includes(l.id));

  return (
    <Screen
      footer={
        <View style={{ gap: space.xs }}>
          <Button title={data?.ridden ? 'Ride it again' : 'Ride this stop'} icon="play" onPress={() => router.push({ pathname: '/ride/[id]', params: { id: topic.id } })} />
          <Button
            kind="secondary"
            title={best !== undefined ? `Retake quick check, best ${Math.round(best * 100)}%` : `${QUICK_CHECK}-question quick check`}
            icon="checkCircle"
            onPress={() => router.push({ pathname: '/quiz', params: { mode: 'quick', ref: topic.id } })}
          />
        </View>
      }
    >
      <Stack.Screen options={{ title: topic.title }} />
      <Txt variant="title2" accessibilityRole="header">
        {topic.title}
      </Txt>
      <Txt variant="callout" tone="secondary" style={{ marginTop: -space.xs }}>
        {topic.summary}
      </Txt>

      <SectionHeader title="Key points" />
      <View>
        {topic.keyPoints.map((p, i) => {
          const { title, text } = splitPoint(p);
          return (
            <Animated.View key={i} entering={enter(i)} style={{ flexDirection: 'row', gap: space.sm }}>
              <View style={{ width: 32, alignItems: 'center' }}>
                <View style={{ position: 'absolute', top: i ? 0 : 16, bottom: 0, width: 9, borderRadius: i === topic.keyPoints.length - 1 ? 5 : 0, backgroundColor: color }} />
                <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 4, borderColor: colors.text, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt variant="footnote" weight="800" maxFontSizeMultiplier={1.1}>
                    {i + 1}
                  </Txt>
                </View>
              </View>
              <View style={{ flex: 1, paddingTop: 4, paddingBottom: space.lg, gap: 2 }}>
                {title && <Txt variant="headline">{title}</Txt>}
                <Txt variant="body">{text}</Txt>
              </View>
            </Animated.View>
          );
        })}
      </View>

      {(deck || labs.length > 0) && (
        <>
          <SectionHeader title="Practice more" />
          <ListGroup>
            {deck && (
              <ListRow
                icon="cards"
                title={`${deck.title} flashcards`}
                subtitle="Spaced-repetition review"
                onPress={() => router.push({ pathname: '/flashcards', params: { deck: deck.id } })}
              />
            )}
            {labs.map((l) => (
              <ListRow key={l.id} icon="terminal" title={l.title} subtitle="Hands-on lab" onPress={() => router.push({ pathname: '/labs/[id]', params: { id: l.id } })} />
            ))}
          </ListGroup>
        </>
      )}
    </Screen>
  );
}
