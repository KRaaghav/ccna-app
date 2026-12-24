import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SignTile } from '../../components/SignTile';
import { IconName, Screen } from '../../components/ui';
import { TOOLS } from '../../data/reference';
import { enter, space, topicColor, useTheme } from '../../theme';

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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {TOOLS.map((t, i) => (
            <SignTile key={t.id} icon={ICONS[t.id]} color={topicColor(colors, i + 1)} title={t.title} body={t.body} onPress={() => router.push({ pathname: '/toolbox/[tool]', params: { tool: t.id } })} />
          ))}
        </View>
      </Animated.View>
    </Screen>
  );
}
