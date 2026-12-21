import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { PressableCard, Row, Screen, Txt } from '../../components/legacy';
import { TOOLS } from '../../data/reference';
import { useTheme } from '../../hooks/useTheme';

export default function Toolbox() {
  const { colors } = useTheme();
  return (
    <Screen edges={[]}>
      {TOOLS.map((t) => (
        <PressableCard key={t.id} onPress={() => router.push({ pathname: '/toolbox/[tool]', params: { tool: t.id } })} accessibilityLabel={`${t.title}. ${t.body}`}>
          <Row>
            <Txt style={{ fontSize: 26 }}>{t.icon}</Txt>
            <View style={{ flex: 1 }}>
              <Txt variant="label">{t.title}</Txt>
              <Txt variant="caption" muted>
                {t.body}
              </Txt>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </Row>
        </PressableCard>
      ))}
    </Screen>
  );
}
