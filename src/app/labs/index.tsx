import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { PressableCard, Row, Screen, Txt } from '../../components/legacy';
import { LABS } from '../../data/labs';
import { useFocusLoad } from '../../hooks/useLoad';
import { useTheme } from '../../hooks/useTheme';
import { getLabsDone } from '../../lib/db';

export default function LabList() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data: done } = useFocusLoad(() => getLabsDone(db));
  return (
    <Screen edges={[]}>
      <Txt muted>Configure the simulated devices until every task turns green. Hints and an AI coach are there if you get stuck.</Txt>
      {LABS.map((lab) => {
        const complete = done?.has(lab.id);
        return (
          <PressableCard
            key={lab.id}
            onPress={() => router.push({ pathname: '/labs/[id]', params: { id: lab.id } })}
            accessibilityLabel={`${lab.title}. ${lab.summary}. ${complete ? 'Completed' : ''}`}
          >
            <Row>
              <Txt style={{ fontSize: 28 }}>{lab.icon}</Txt>
              <View style={{ flex: 1 }}>
                <Txt variant="label">{lab.title}</Txt>
                <Txt variant="caption" muted>
                  {lab.summary}
                </Txt>
                <Txt variant="caption" muted>
                  {'●'.repeat(lab.difficulty)}
                  {'○'.repeat(3 - lab.difficulty)} • {lab.tasks.length} tasks
                </Txt>
              </View>
              {complete ? (
                <Ionicons name="checkmark-circle" size={26} color={colors.success} />
              ) : (
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              )}
            </Row>
          </PressableCard>
        );
      })}
    </Screen>
  );
}
