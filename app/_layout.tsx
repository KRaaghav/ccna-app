// App shell: settings, database and navigation stack.

import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { maintainStreak, migrate } from '../lib/db';
import { SettingsProvider, useSettings } from '../hooks/useSettings';
import { useTheme } from '../hooks/useTheme';

// Show reminder banners even if the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function initDb(db: Parameters<typeof migrate>[0]) {
  await migrate(db);
  await maintainStreak(db);
}

function Shell() {
  const { colors, isDark } = useTheme();
  const { loaded } = useSettings();
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return (
    <SQLiteProvider databaseName="uplink.db" onInit={initDb}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.accent,
          headerTitleStyle: { color: colors.text, fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="quiz" options={{ title: 'Quiz', gestureEnabled: false }} />
        <Stack.Screen name="results/[id]" options={{ title: 'Results' }} />
        <Stack.Screen name="subnet" options={{ title: 'Subnet Trainer' }} />
        <Stack.Screen name="flashcards" options={{ title: 'Flashcards' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="about" options={{ title: 'About' }} />
        <Stack.Screen name="plan" options={{ title: 'Study Plan' }} />
        <Stack.Screen name="pomodoro" options={{ title: 'Focus Timer' }} />
        <Stack.Screen name="badges" options={{ title: 'Badges' }} />
        <Stack.Screen name="simulator" options={{ title: 'IOS Simulator' }} />
        <Stack.Screen name="labs/index" options={{ title: 'Guided Labs' }} />
        <Stack.Screen name="labs/[id]" options={{ title: 'Lab' }} />
        <Stack.Screen name="toolbox/index" options={{ title: 'Toolbox' }} />
        <Stack.Screen name="toolbox/[tool]" options={{ title: 'Tool' }} />
        <Stack.Screen name="tutor" options={{ title: 'AI Tutor' }} />
        <Stack.Screen name="ai-practice" options={{ title: 'AI Practice' }} />
      </Stack>
    </SQLiteProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <Shell />
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
