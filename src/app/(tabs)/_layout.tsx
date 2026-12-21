import { Tabs } from 'expo-router';
import React from 'react';
import { ColorValue, StyleSheet } from 'react-native';
import { Icon, IconName } from '../../components/ui';
import { useHaptics } from '../../hooks/useHaptics';
import { useTheme } from '../../theme';

// Outline when inactive, solid when active (Heroicons).
const tabIcon = (name: IconName) =>
  function TabIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return <Icon name={name} solid={focused} color={color as string} size={26} />;
  };

export default function TabLayout() {
  const { colors } = useTheme();
  const haptics = useHaptics();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarAllowFontScaling: false,
      }}
      screenListeners={{ tabPress: () => haptics.select() }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="practice" options={{ title: 'Study', tabBarIcon: tabIcon('academic') }} />
      <Tabs.Screen name="lab" options={{ title: 'Labs', tabBarIcon: tabIcon('terminal') }} />
      <Tabs.Screen name="cards" options={{ title: 'Cards', tabBarIcon: tabIcon('cards') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: tabIcon('chart') }} />
    </Tabs>
  );
}
