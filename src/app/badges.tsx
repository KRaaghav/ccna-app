import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Icon, Screen, SkeletonScreen, Txt } from '../components/ui';
import { useFocusLoad } from '../hooks/useLoad';
import { BADGES } from '../lib/badges';
import { getBadgeStats } from '../lib/db';
import { enter, radius, space, useTheme } from '../theme';

export default function Badges() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data: stats } = useFocusLoad(() => getBadgeStats(db));
  if (!stats) {
    return (
      <Screen>
        <SkeletonScreen rows={4} />
      </Screen>
    );
  }
  const earned = BADGES.filter((b) => b.earned(stats)).length;

  return (
    <Screen>
      <Txt variant="title2">
        {earned} of {BADGES.length} earned
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {BADGES.map((b, i) => {
          const got = b.earned(stats);
          return (
            <Animated.View
              key={b.id}
              entering={enter(i)}
              accessible
              accessibilityLabel={`${b.title}: ${b.description}. ${got ? 'Earned' : 'Not earned yet'}`}
              style={{
                flexBasis: '47%',
                flexGrow: 1,
                alignItems: 'center',
                gap: 6,
                padding: space.md,
                borderRadius: radius.lg,
                backgroundColor: got ? colors.surface : colors.surfaceMuted,
                borderWidth: got ? 1.5 : 0,
                borderColor: colors.accent,
              }}
            >
              <View style={{ opacity: got ? 1 : 0.35 }}>
                <Txt style={{ fontSize: 40, lineHeight: 48 }}>{b.icon}</Txt>
              </View>
              <Txt variant="headline" center>
                {b.title}
              </Txt>
              <Txt variant="footnote" tone="secondary" center>
                {b.description}
              </Txt>
              {got ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon name="checkCircle" solid size={16} color={colors.success} />
                  <Txt variant="caption" tone="success" weight="700">
                    EARNED
                  </Txt>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon name="lock" size={14} color={colors.textSecondary} />
                  <Txt variant="caption" tone="secondary" weight="600">
                    LOCKED
                  </Txt>
                </View>
              )}
            </Animated.View>
          );
        })}
      </View>
    </Screen>
  );
}
