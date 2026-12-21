// One study topic: key points, then a quick check, related flashcards and labs.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button, Card, ListGroup, ListRow, Screen, SectionHeader, Txt } from '../../components/ui';
import { topicById } from '../../data/blueprint';
import { DECKS } from '../../data/decks';
import { LABS } from '../../data/labs';
import { useFocusLoad } from '../../hooks/useLoad';
import { getBestByRef } from '../../lib/db';
import { QUICK_CHECK } from '../../lib/quizSession';
import { enter, radius, space, topicColor, useTheme } from '../../theme';

export default function TopicScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const topic = topicById(id);
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data: best } = useFocusLoad(async () => (await getBestByRef(db, 'quick'))[id]);
  if (!topic) return null;
  const color = topicColor(colors, topic.section);
  const deck = topic.deck ? DECKS.find((d) => d.id === topic.deck) : undefined;
  const labs = LABS.filter((l) => topic.labs?.includes(l.id));

  return (
    <Screen
      footer={
        <Button
          title={best !== undefined && best !== null ? `Retake quick check (best ${Math.round(best * 100)}%)` : `Take the ${QUICK_CHECK}-question quick check`}
          icon="checkCircle"
          onPress={() => router.push({ pathname: '/quiz', params: { mode: 'quick', ref: topic.id } })}
        />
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
      {topic.keyPoints.map((p, i) => (
        <Animated.View key={i} entering={enter(i)}>
          <Card style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: radius.sm,
                backgroundColor: color + '1F',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt variant="subhead" weight="700" color={color}>
                {i + 1}
              </Txt>
            </View>
            <Txt variant="body" style={{ flex: 1 }}>
              {p}
            </Txt>
          </Card>
        </Animated.View>
      ))}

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
