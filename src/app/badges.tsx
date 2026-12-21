import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { Card, Screen, Txt } from '../components/legacy';
import { useFocusLoad } from '../hooks/useLoad';
import { useTheme } from '../hooks/useTheme';
import { BADGES } from '../lib/badges';
import { getBadgeStats } from '../lib/db';
import { space } from '../lib/theme';

export default function Badges() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data: stats } = useFocusLoad(() => getBadgeStats(db));
  if (!stats) return <Screen edges={[]}>{null}</Screen>;
  const earned = BADGES.filter((b) => b.earned(stats)).length;

  return (
    <Screen edges={[]}>
      <Txt muted>
        {earned} of {BADGES.length} earned
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {BADGES.map((b) => {
          const got = b.earned(stats);
          return (
            <Card
              key={b.id}
              accessible
              accessibilityLabel={`${b.title}: ${b.description}. ${got ? 'Earned' : 'Not earned yet'}`}
              style={{
                flexBasis: '47%',
                flexGrow: 1,
                alignItems: 'center',
                opacity: got ? 1 : 0.55,
                borderColor: got ? colors.accent : colors.border,
                borderWidth: got ? 2 : 1,
              }}
            >
              <Txt style={{ fontSize: 40, opacity: got ? 1 : 0.35 }}>{b.icon}</Txt>
              <Txt variant="label" center>
                {b.title}
              </Txt>
              <Txt variant="caption" muted center>
                {b.description}
              </Txt>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
