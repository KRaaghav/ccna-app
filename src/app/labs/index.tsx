import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { CardButton, Icon, IconBadge, Screen, SkeletonScreen, Tag, Txt } from '../../components/ui';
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
        Configure the simulated devices until every task turns green. Hints and an AI coach help if you get stuck.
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
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <IconBadge name={complete ? 'checkCircle' : 'terminal'} color={complete ? colors.success : colors.accent} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Txt variant="headline">{lab.title}</Txt>
                    <Txt variant="footnote" tone="secondary">
                      {lab.summary}
                    </Txt>
                    <View style={{ flexDirection: 'row', gap: space.xs }}>
                      <Tag label={LEVEL[lab.difficulty]} color={[colors.success, colors.warning, colors.danger][lab.difficulty - 1]} />
                      <Tag label={`${lab.tasks.length} tasks`} color={colors.textSecondary} />
                    </View>
                  </View>
                  <Icon name="chevronRight" size={18} color={colors.textTertiary} />
                </View>
              </CardButton>
            </Animated.View>
          );
        })
      )}
    </Screen>
  );
}
