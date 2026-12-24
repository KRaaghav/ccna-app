// One study topic: key points, then a quick check, related flashcards and labs.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Lost } from '../../components/Lost';
import { Button, Icon, ListGroup, ListRow, Pressy, Screen, SectionHeader, Txt } from '../../components/ui';
import { topicById, topicsForSection } from '../../data/blueprint';
import { DECKS } from '../../data/decks';
import { LABS } from '../../data/labs';
import { useFocusLoad } from '../../hooks/useLoad';
import { getBestByRef, getRides } from '../../lib/db';
import { QUICK_CHECK } from '../../lib/quizSession';
import { splitPoint } from '../../lib/ride';
import { enter, GUTTER, inkOn, radius, space, topicColor, useTheme } from '../../theme';

export default function TopicScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const topic = topicById(id);
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data } = useFocusLoad(async () => ({ best: (await getBestByRef(db, 'quick'))[id] as number | undefined, ridden: (await getRides(db)).has(id) }));
  const best = data?.best;
  if (!topic) return <Lost />;
  const color = topicColor(colors, topic.section);
  const ink = inkOn(color);
  const line = topicsForSection(topic.section);
  const next = line[line.findIndex((t) => t.id === topic.id) + 1];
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
      <View style={{ margin: -GUTTER, marginBottom: 0, padding: space.lg, paddingBottom: space.lg, backgroundColor: color, gap: space.sm }}>
        <View style={{ gap: 4 }}>
          <Txt variant="title1" color={ink} accessibilityRole="header">
            {topic.title}
          </Txt>
          <Txt variant="callout" color={ink}>
            {topic.summary}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          <Done ok={!!data?.ridden} label={data?.ridden ? 'Lesson done' : 'Lesson not done yet'} ink={ink} />
          <Done ok={(best ?? 0) >= 0.8} label={best === undefined ? 'Quick check not taken' : `Quick check ${Math.round(best * 100)}%`} ink={ink} />
        </View>
      </View>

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

      {next && (
        <Pressy
          onPress={() => router.replace({ pathname: '/topic/[id]', params: { id: next.id } })}
          pressScale={0.99}
          accessibilityLabel={`Next stop, ${next.title}`}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, minHeight: 60, paddingHorizontal: space.md, borderRadius: radius.md + 2, borderWidth: 2, borderBottomWidth: 5, borderColor: colors.border, backgroundColor: colors.surface }}
        >
          <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 5, borderColor: color, backgroundColor: colors.background }} />
          <View style={{ flex: 1 }}>
            <Txt variant="footnote" tone="secondary">
              Next stop
            </Txt>
            <Txt variant="headline">{next.title}</Txt>
          </View>
          <Icon name="arrowRight" size={20} color={colors.accent} />
        </Pressy>
      )}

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

function Done({ ok, label, ink }: { ok: boolean; label: string; ink: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 3, borderColor: ink, alignItems: 'center', justifyContent: 'center' }}>{ok && <Icon name="check" solid size={13} color={ink} />}</View>
      <Txt variant="subhead" weight="700" color={ink}>
        {label}
      </Txt>
    </View>
  );
}
