// App shell: settings, database, theme and the navigation stack.

import { Overpass_400Regular } from '@expo-google-fonts/overpass/400Regular';
import { Overpass_600SemiBold } from '@expo-google-fonts/overpass/600SemiBold';
import { Overpass_700Bold } from '@expo-google-fonts/overpass/700Bold';
import { Overpass_900Black } from '@expo-google-fonts/overpass/900Black';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { DialogHost } from '../components/DialogHost';
import { Button, Txt } from '../components/ui';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SettingsProvider, useSettings } from '../hooks/useSettings';
import { maintainStreak, migrate } from '../lib/db';
import { font, space, useTheme } from '../theme';

// Show reminder banners even if the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// Keep the tabs underneath every screen, so a screen opened directly (a reloaded
// web page, a notification) still has a working back arrow.
export const unstable_settings = { anchor: '(tabs)' };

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
  lanterns: 'Lantern Sky',
  'ai-practice': 'AI Practice',
  'ride/[id]': 'Lesson',
  'port-rush': 'Port Rush',
  locker: 'Pip’s Locker',
  search: 'Search',
  tickets: 'Repair tickets',
};

function Shell() {
  const { colors, isDark } = useTheme();
  const { loaded } = useSettings();
  // Web only: the browser database can be briefly locked by another tab or a
  // page that's still closing. Retry a few times, then explain instead of crashing.
  const [attempt, setAttempt] = useState(0);
  const [dbError, setDbError] = useState<Error | null>(null);
  const onDbError = (e: Error) => {
    if (attempt < 3) setTimeout(() => setAttempt((a) => a + 1), 800);
    else setDbError(e);
  };
  // If a font fails to load, carry on with the system font.
  const [fontsLoaded, fontError] = useFonts({ Overpass_400Regular, Overpass_600SemiBold, Overpass_700Bold, Overpass_900Black });
  if (!loaded || (!fontsLoaded && !fontError)) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  if (dbError) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: space.xl, justifyContent: 'center', gap: space.md }}>
        <Txt variant="title2" center>
          Uplink is open somewhere else
        </Txt>
        <Txt variant="body" tone="secondary" center>
          {Platform.OS === 'web' ? 'Close any other Uplink tabs, then reload this page.' : 'Please close and reopen Uplink.'}
        </Txt>
        {Platform.OS === 'web' && <Button title="Reload" onPress={() => globalThis.location?.reload()} />}
      </View>
    );
  }
  return (
    <SQLiteProvider key={attempt} databaseName="uplink.db" onInit={initDb} onError={onDbError}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.accent,
          headerTitleStyle: { color: colors.text, fontFamily: font.black },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
          headerBackButtonDisplayMode: 'minimal',
          animation: 'default',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="quiz" options={{ title: TITLES.quiz, gestureEnabled: false }} />
        <Stack.Screen name="results/[id]" options={{ title: TITLES['results/[id]'], animation: 'fade' }} />
        {Object.entries(TITLES)
          .filter(([name]) => !['quiz', 'results/[id]'].includes(name))
          .map(([name, title]) => (
            <Stack.Screen key={name} name={name} options={{ title }} />
          ))}
      </Stack>
      <DialogHost />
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
