import { router } from 'expo-router';
import React from 'react';
import Animated from 'react-native-reanimated';
import { IconName, ListGroup, ListRow, Screen } from '../../components/ui';
import { TOOLS } from '../../data/reference';
import { enter, topicColor, useTheme } from '../../theme';

const ICONS: Record<string, IconName> = {
  subnet: 'calculator',
  convert: 'code',
  wildcard: 'puzzle',
  ports: 'server',
  ad: 'map',
  cheatsheet: 'document',
};

export default function Toolbox() {
  const { colors } = useTheme();
  return (
    <Screen>
      <Animated.View entering={enter(0)}>
        <ListGroup>
          {TOOLS.map((t, i) => (
            <ListRow key={t.id} icon={ICONS[t.id]} iconColor={topicColor(colors, i + 1)} title={t.title} subtitle={t.body} onPress={() => router.push({ pathname: '/toolbox/[tool]', params: { tool: t.id } })} />
          ))}
        </ListGroup>
      </Animated.View>
    </Screen>
  );
}
