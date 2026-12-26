// App shell: settings, database, theme and the navigation stack.

import { Overpass_400Regular } from '@expo-google-fonts/overpass/400Regular';
import { Overpass_600SemiBold } from '@expo-google-fonts/overpass/600SemiBold';
import { Overpass_700Bold } from '@expo-google-fonts/overpass/700Bold';
import { Overpass_900Black } from '@expo-google-fonts/overpass/900Black';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { ErrorBoundaryProps, router, Stack, useRootNavigationState, useSegments } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Text, useColorScheme, View } from 'react-native';
import { Login } from '../components/account/Login';
import { useDesk } from '../hooks/useDesk';
import { AccountProvider, useAccount } from '../hooks/useAccount';
import { SideNav } from '../components/SideNav';
import { SoundKeeper } from '../components/Sound';
import { DialogHost } from '../components/DialogHost';
import { QUIET } from '../components/quiet/NightScene';
import { Button, Txt } from '../components/ui';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SettingsProvider, useSettings } from '../hooks/useSettings';
import { canSave, startWebApp } from '../lib/webApp';
import { maintainStreak, migrate } from '../lib/db';
import { dark, font, light, PAGE, space, useTheme } from '../theme';

// Show reminder banners even if the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Shown instead of a blank page if a screen crashes. Your progress is saved separately, so it's safe. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, backgroundColor: '#14213A', alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.md }}>
      <Text style={{ color: '#FFFFFF', fontSize: 26, fontWeight: '800', textAlign: 'center' }}>Something broke on this screen</Text>
      <Text style={{ color: '#C9D3E8', fontSize: 17, lineHeight: 24, textAlign: 'center', maxWidth: 420 }}>Your progress is saved. Try again, and if it keeps happening, close Uplink and open it again.</Text>
      <Pressable onPress={retry} accessibilityRole="button" style={{ backgroundColor: '#FFCC1F', borderRadius: 14, paddingHorizontal: 28, paddingVertical: 14 }}>
        <Text style={{ color: '#14213A', fontSize: 18, fontWeight: '800' }}>Try again</Text>
      </Pressable>
    </View>
  );
}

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
  subnet: 'Subnet practice',
  flashcards: 'Flashcards',
  settings: 'Settings',
  account: 'Account',
  about: 'About',
  plan: 'Study plan',
  pomodoro: 'Focus timer',
  badges: 'Badges',
  simulator: 'Command line sandbox',
  privacy: 'Privacy',
  'labs/index': 'Guided labs',
  'labs/[id]': 'Lab',
  'toolbox/index': 'Toolbox',
  'toolbox/[tool]': 'Tool',
  tutor: 'Ask Pip',
  quiet: 'Quiet car',
  zen: 'Breathe',
  lanterns: 'Lantern Sky',
  'ai-practice': 'AI Practice',
  'ride/[id]': 'Lesson',
  'port-rush': 'Port Rush',
  locker: 'Pip’s locker',
  search: 'Search',
  tickets: 'Repair tickets',
};

/** Screens with their own layout, kept to one readable column on a large window. */
const NARROW = ['tutor', 'ride/[id]', 'port-rush', 'onboarding'];

const TAB_NAMES: Record<string, string> = { index: 'Home', practice: 'Study', lab: 'Labs', cards: 'Cards', progress: 'Progress' };

function Shell() {
  const { session } = useAccount();
  const { colors, isDark } = useTheme();
  const { loaded } = useSettings();
  // The browser tab says which page you're on.
  const segments = useSegments() as string[];
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const name = segments[0] === '(tabs)' ? TAB_NAMES[segments[1] ?? 'index'] : (TITLES[segments.join('/')] ?? TITLES[`${segments[0]}/index`]);
    document.title = name ? `${name} | Uplink` : 'Uplink';
  });
  // Web only: anything showing around the app matches the screen, dark in the Quiet car
  // and the tab bar's color under the tabs.
  const desk = useDesk();
  const around = ['quiet', 'zen', 'lanterns'].includes(segments[0]) ? QUIET.night : segments[0] === '(tabs)' && !desk ? colors.surface : colors.background;
  useEffect(() => {
    if (Platform.OS === 'web') document.body.style.backgroundColor = around;
  }, [around]);
  // Web only: the browser database can be briefly locked by another tab or a
  // page that's still closing. Retry a few times, then explain instead of crashing.
  const [started, setStarted] = useState(Platform.OS !== 'web');
  useEffect(() => {
    if (Platform.OS === 'web') startWebApp().then((ok) => ok && setStarted(true));
  }, []);
  const [attempt, setAttempt] = useState(0);
  const [dbError, setDbError] = useState<'open elsewhere' | 'private' | null>(null);
  const onDbError = (e: Error) => {
    if (attempt < 6) setTimeout(() => setAttempt((a) => a + 1), 800);
    else {
      console.warn('The database didn’t open:', e.message);
      canSave().then((ok) => setDbError(ok ? 'open elsewhere' : 'private'));
    }
  };
  // If a font fails to load, carry on with the system font.
  const [fontsLoaded, fontError] = useFonts({ Overpass_400Regular, Overpass_600SemiBold, Overpass_700Bold, Overpass_900Black });
  if (!started || !loaded || (!fontsLoaded && !fontError)) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  if (!session) {
    return (
      <>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Login />
        <DialogHost />
      </>
    );
  }
  if (dbError) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: space.xl, justifyContent: 'center', gap: space.md }}>
        <Txt variant="title2" center>
          {dbError === 'private' ? 'This window can’t save your progress' : 'Uplink is open somewhere else'}
        </Txt>
        <Txt variant="body" tone="secondary" center>
          {dbError === 'private' ? 'Private windows block saving. Open this page in a normal window, in Safari, Chrome, Edge or Firefox.' : Platform.OS === 'web' ? 'Close any other Uplink tabs, then reload this page.' : 'Please close and reopen Uplink.'}
        </Txt>
        {Platform.OS === 'web' && <Button title="Reload" onPress={() => globalThis.location?.reload()} />}
      </View>
    );
  }
  return (
    <SQLiteProvider key={attempt} databaseName={session.db} onInit={initDb} onError={onDbError}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.background }}>
      <SideNav />
      <View style={{ flex: 1 }}>
      <Stack
        screenLayout={({ children, route }) => (NARROW.includes(route.name) ? <View style={{ flex: 1, width: '100%', maxWidth: PAGE, alignSelf: 'center' }}>{children}</View> : <>{children}</>)}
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
      </View>
      </View>
      <SoundKeeper />
      <IntroFirst />
      <DialogHost />
    </SQLiteProvider>
  );
}

/** A new account sees the intro first, whatever page the address points to. */
function IntroFirst() {
  const { settings } = useSettings();
  const ready = !!useRootNavigationState()?.key;
  const first = useSegments()[0];
  useEffect(() => {
    if (ready && !settings.onboarded && first !== 'onboarding') router.replace('/onboarding');
  }, [ready, settings.onboarded, first]);
  return null;
}

/** Each account has its own settings and database. The key starts fresh when the account changes. */
function Session() {
  const { loaded, session, store } = useAccount();
  // Settings aren't open yet, so go by the device's own light or dark mode.
  const isDark = useColorScheme() === 'dark';
  if (!loaded) return <View style={{ flex: 1, backgroundColor: (isDark ? dark : light).background }} />;
  const key = session?.settingsKey ?? store.guest.settingsKey;
  return (
    <SettingsProvider key={`${store.current}:${key}`} storageKey={key}>
      <Shell />
    </SettingsProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AccountProvider>
        <Session />
      </AccountProvider>
    </SafeAreaProvider>
  );
}
