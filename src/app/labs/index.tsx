import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { CardButton, Icon, Screen, SkeletonScreen, Txt } from '../../components/ui';
import { Topology } from '../../components/Topology';
import { LABS } from '../../data/labs';
import { useFocusLoad } from '../../hooks/useLoad';
import { getLabsDone } from '../../lib/db';
import { enter, space, useTheme } from '../../theme';

const LEVEL = ['', 'Beginner', 'Intermediate', 'Advanced'];

export default function LabList() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data: done } = useFocusLoad(() => getLabsDone(db));
  return (
    <Screen>
      <Txt variant="callout" tone="secondary">
        Each lab walks you through one job, step by step. Stuck on a step? It can show you what to type and what each command means.
      </Txt>
      {!done ? (
        <SkeletonScreen rows={6} />
      ) : (
        LABS.map((lab, i) => {
          const complete = done.has(lab.id);
          return (
            <Animated.View key={lab.id} entering={enter(i)}>
              <CardButton
                onPress={() => router.push({ pathname: '/labs/[id]', params: { id: lab.id } })}
                accessibilityLabel={`${lab.title}. ${lab.summary}. ${LEVEL[lab.difficulty]}. ${lab.tasks.length} tasks. ${complete ? 'Completed.' : ''}`}
              >
                <Topology topology={lab.topology} height={118} bare up={complete} />
                <View style={{ gap: 3 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                    <Txt variant="title3" style={{ flex: 1 }}>
                      {lab.title}
                    </Txt>
                    {complete && <Icon name="checkCircle" solid size={24} color={colors.success} />}
                  </View>
                  <Txt variant="callout" tone="secondary">
                    {lab.summary}
                  </Txt>
                  <Txt variant="footnote" weight="700">
                    {LEVEL[lab.difficulty]}, {lab.tasks.length} steps
                  </Txt>
                </View>
              </CardButton>
            </Animated.View>
          );
        })
      )}
    </Screen>
  );
}
