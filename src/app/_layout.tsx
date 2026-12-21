// App shell: settings, database, theme and the navigation stack.

import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SettingsProvider, useSettings } from '../hooks/useSettings';
import { maintainStreak, migrate } from '../lib/db';
import { useTheme } from '../theme';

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

const TITLES: Record<string, string> = {
  quiz: 'Quiz',
  'results/[id]': 'Results',
  'section/[id]': 'Section',
  'topic/[id]': 'Topic',
  subnet: 'Subnet Trainer',
  flashcards: 'Flashcards',
  settings: 'Settings',
  about: 'About',
  plan: 'Study Plan',
  pomodoro: 'Focus Timer',
  badges: 'Badges',
  simulator: 'IOS Simulator',
  'labs/index': 'Guided Labs',
  'labs/[id]': 'Lab',
  'toolbox/index': 'Toolbox',
  'toolbox/[tool]': 'Tool',
  tutor: 'Ask Pip',
  zen: 'Zen Break',
  'ai-practice': 'AI Practice',
};

function Shell() {
  const { colors, isDark } = useTheme();
  const { loaded } = useSettings();
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  return (
    <SQLiteProvider databaseName="uplink.db" onInit={initDb}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.accent,
          headerTitleStyle: { color: colors.text, fontWeight: '600' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
          headerBackButtonDisplayMode: 'minimal',
          animation: 'default',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="quiz" options={{ title: TITLES.quiz, gestureEnabled: false }} />
        <Stack.Screen name="results/[id]" options={{ title: TITLES['results/[id]'], animation: 'fade' }} />
        {Object.entries(TITLES)
          .filter(([name]) => !['quiz', 'results/[id]'].includes(name))
          .map(([name, title]) => (
            <Stack.Screen key={name} name={name} options={{ title }} />
          ))}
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
