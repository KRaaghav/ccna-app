// One exam section: mastery, practice exam, topics (with quick checks) and labs.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { showAlert } from '../../lib/alert';
import Animated from 'react-native-reanimated';
import { Lost } from '../../components/Lost';
import { LineStops } from '../../components/LineStops';
import { Button, Card, CountUp, IconBadge, ListGroup, ListRow, Screen, SectionHeader, SkeletonScreen, Txt } from '../../components/ui';
import { SECTIONS, topicsForSection } from '../../data/blueprint';
import { LABS } from '../../data/labs';
import { useFocusLoad } from '../../hooks/useLoad';
import { getBestByRef, getLabsDone, getMastery } from '../../lib/db';
import { SECTION_EXAM } from '../../lib/quizSession';
import { Topic } from '../../lib/types';
import { enter, GUTTER, space, topicColor, useTheme } from '../../theme';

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

  if (!section) return <Lost />;
  const topics = topicsForSection(sectionId);
  const labIds = [...new Set(topics.flatMap((t) => t.labs ?? []))];
  const labs = LABS.filter((l) => labIds.includes(l.id));
  const color = topicColor(colors, sectionId);
  const passed = topics.filter((t) => (data?.quick[t.id] ?? 0) >= 0.8).length;
  const nextId = topics.find((t) => (data?.quick[t.id] ?? 0) < 0.8)?.id;
  const best = data?.exams[String(sectionId)];

  return (
    <Screen>
      <Stack.Screen options={{ title: `Section ${sectionId}` }} />
      {!data ? (
        <SkeletonScreen rows={5} />
      ) : (
        <>
          <View style={{ margin: -GUTTER, marginBottom: 0, padding: space.lg, backgroundColor: colors.hero, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 9, backgroundColor: color }} />
            <View style={{ flex: 1, gap: 4, paddingBottom: space.xs }}>
              <Txt variant="title1" color={colors.onHero} accessibilityRole="header">
                {section.title}
              </Txt>
              <Txt variant="subhead" weight="700" color={colors.cta}>
                {Math.round(section.weight * 100)}% of the exam, {passed} of {topics.length} topics passed
              </Txt>
              <Txt variant="subhead" color={colors.heroMuted}>
                {section.blurb}
              </Txt>
            </View>
            <View accessible accessibilityLabel={`${Math.round(data.mastery[sectionId] * 100)} percent mastery`} style={{ alignItems: 'center' }}>
              <CountUp to={Math.round(data.mastery[sectionId] * 100)} suffix="%" variant="title1" color={colors.onHero} />
              <Txt variant="caption" color={colors.heroMuted}>
                mastery
              </Txt>
            </View>
          </View>

          <Animated.View entering={enter(1)}>
            <LineStops
              color={color}
              stops={topics.map((t) => {
                const score = data.quick[t.id];
                return {
                  id: t.id,
                  title: t.title,
                  body: score !== undefined ? `Quick check best: ${Math.round(score * 100)}%` : t.summary,
                  state: (score ?? 0) >= 0.8 ? 'done' : t.id === nextId ? 'next' : 'todo',
                  onPress: () => router.push({ pathname: '/topic/[id]', params: { id: t.id } }),
                };
              })}
            />
          </Animated.View>

          <Animated.View entering={enter(2)}>
            <Card style={{ gap: space.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <IconBadge name="flag" color={color} size={44} />
                <View style={{ flex: 1 }}>
                  <Txt variant="title3">End of the line</Txt>
                  <Txt variant="subhead" tone="secondary">
                    Section practice exam{best !== undefined ? `, best ${Math.round(best * 100)}%` : ''}
                  </Txt>
                </View>
              </View>
              <Txt variant="subhead" tone="secondary">
                {SECTION_EXAM.count} questions in {SECTION_EXAM.seconds / 60} minutes. Answers are revealed at the end.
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

          {labs.length > 0 && (
            <>
              <SectionHeader title="Change here for labs" />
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
