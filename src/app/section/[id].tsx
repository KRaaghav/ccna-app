// One exam section: mastery, practice exam, topics (with quick checks) and labs.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { showAlert } from '../../lib/alert';
import Animated from 'react-native-reanimated';
import { Button, Card, Icon, ListGroup, ListRow, ProgressRing, Screen, SectionHeader, SkeletonScreen, Txt } from '../../components/ui';
import { SECTIONS, topicsForSection } from '../../data/blueprint';
import { LABS } from '../../data/labs';
import { useFocusLoad } from '../../hooks/useLoad';
import { getBestByRef, getLabsDone, getMastery } from '../../lib/db';
import { SECTION_EXAM } from '../../lib/quizSession';
import { Topic } from '../../lib/types';
import { enter, space, topicColor, useTheme } from '../../theme';

export default function SectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sectionId = Number(id) as Topic;
  const section = SECTIONS.find((s) => s.id === sectionId);
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data } = useFocusLoad(async () => ({
    mastery: await getMastery(db),
    quick: await getBestByRef(db, 'quick'),
    exams: await getBestByRef(db, 'section'),
    labsDone: await getLabsDone(db),
  }));

  if (!section) return null;
  const topics = topicsForSection(sectionId);
  const labIds = [...new Set(topics.flatMap((t) => t.labs ?? []))];
  const labs = LABS.filter((l) => labIds.includes(l.id));
  const color = topicColor(colors, sectionId);
  const best = data?.exams[String(sectionId)];

  return (
    <Screen>
      <Stack.Screen options={{ title: section.title }} />
      {!data ? (
        <SkeletonScreen rows={5} />
      ) : (
        <>
          <Animated.View entering={enter(0)}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg }}>
              <ProgressRing value={data.mastery[sectionId]} size={88} stroke={9} color={color} caption="Mastery" />
              <View style={{ flex: 1, gap: 4 }}>
                <Txt variant="footnote" tone="secondary" weight="600">
                  SECTION {sectionId} · {Math.round(section.weight * 100)}% OF EXAM
                </Txt>
                <Txt variant="callout">{section.blurb}</Txt>
              </View>
            </Card>
          </Animated.View>

          <Animated.View entering={enter(1)}>
            <Card style={{ gap: space.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <Icon name="clipboardCheck" color={color} />
                <Txt variant="headline" style={{ flex: 1 }}>
                  Section practice exam
                </Txt>
                {best !== undefined && (
                  <Txt variant="subhead" tone="secondary">
                    Best {Math.round(best * 100)}%
                  </Txt>
                )}
              </View>
              <Txt variant="footnote" tone="secondary">
                {SECTION_EXAM.count} questions · {SECTION_EXAM.seconds / 60} minutes · answers revealed at the end
              </Txt>
              <Button
                title="Start practice exam"
                onPress={() =>
                  showAlert(`${section.title} practice exam`, `${SECTION_EXAM.count} questions in ${SECTION_EXAM.seconds / 60} minutes. Ready?`, [
                    { text: 'Not now', style: 'cancel' },
                    { text: 'Start', onPress: () => router.push({ pathname: '/quiz', params: { mode: 'section', topic: String(sectionId) } }) },
                  ])
                }
              />
            </Card>
          </Animated.View>

          <SectionHeader title="Topics" />
          <Animated.View entering={enter(2)}>
            <ListGroup>
              {topics.map((t) => {
                const score = data.quick[t.id];
                const done = (score ?? 0) >= 0.8;
                return (
                  <ListRow
                    key={t.id}
                    title={t.title}
                    subtitle={score !== undefined ? `Quick check best: ${Math.round(score * 100)}%` : t.summary}
                    icon={done ? 'checkCircle' : 'book'}
                    iconColor={done ? colors.success : color}
                    onPress={() => router.push({ pathname: '/topic/[id]', params: { id: t.id } })}
                    accessibilityLabel={`${t.title}. ${done ? 'Checked.' : ''} ${t.summary}`}
                  />
                );
              })}
            </ListGroup>
          </Animated.View>

          {labs.length > 0 && (
            <>
              <SectionHeader title="Hands-on labs" />
              <Animated.View entering={enter(3)}>
                <ListGroup>
                  {labs.map((l) => (
                    <ListRow
                      key={l.id}
                      title={l.title}
                      subtitle={l.summary}
                      icon={data.labsDone.has(l.id) ? 'checkCircle' : 'terminal'}
                      iconColor={data.labsDone.has(l.id) ? colors.success : colors.accent}
                      onPress={() => router.push({ pathname: '/labs/[id]', params: { id: l.id } })}
                    />
                  ))}
                </ListGroup>
              </Animated.View>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
