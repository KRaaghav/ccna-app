// Navigation for wide windows: a transit line down the side, one stop per place.

import { Href, router, usePathname } from 'expo-router';
import React, { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount } from '../hooks/useAccount';
import { Avatar } from './account/Avatar';
import { useDesk } from '../hooks/useDesk';
import { listen } from '../hooks/useKeys';
import { showAlert } from '../lib/alert';
import { inkOn, radius, space, useTheme } from '../theme';
import { Icon, IconName, Pressy, Txt } from './ui';

interface Stop {
  href: Href;
  title: string;
  icon: IconName;
  /** Screens that belong to this stop. */
  under: string[];
}
const MAIN: Stop[] = [
  { href: '/', title: 'Home', icon: 'home', under: [] },
  { href: '/practice', title: 'Study', icon: 'academic', under: ['/section', '/topic', '/quiz', '/results', '/ride', '/ai-practice'] },
  { href: '/lab', title: 'Labs', icon: 'terminal', under: ['/labs', '/tickets', '/simulator', '/subnet', '/port-rush'] },
  { href: '/cards', title: 'Cards', icon: 'cards', under: ['/flashcards'] },
  { href: '/progress', title: 'Progress', icon: 'chart', under: ['/badges'] },
];
const MORE: Stop[] = [
  { href: '/tutor', title: 'Ask Pip', icon: 'chat', under: [] },
  { href: '/plan', title: 'Study plan', icon: 'map', under: [] },
  { href: '/pomodoro', title: 'Focus timer', icon: 'clock', under: [] },
  { href: '/toolbox', title: 'Calculators', icon: 'wrench', under: [] },
  { href: '/quiet', title: 'Quiet car', icon: 'moon', under: [] },
  { href: '/locker', title: 'Pip’s locker', icon: 'star', under: [] },
  { href: '/search', title: 'Search', icon: 'search', under: [] },
  { href: '/settings', title: 'Settings', icon: 'cog', under: ['/about', '/account'] },
];
/** Screens that fill the window. */
const ALONE = ['/onboarding', '/quiet', '/zen', '/lanterns'];

const SHORTCUTS = 'Quizzes: 1 to 6 (or A to F) picks an answer, Enter checks it and moves on.\n\nFlashcards: Space flips, 1 is not yet, 2 is know it, U takes back the last card.\n\nAnywhere: / searches, ? shows this list, Esc closes a dialog.';

export function SideNav() {
  const desk = useDesk();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { session, store } = useAccount();
  const account = session?.account;
  const alone = ALONE.some((p) => path.startsWith(p));
  useEffect(() => {
    if (alone) return;
    return listen(() => ({ '/': () => router.navigate('/search'), '?': () => showAlert('Keyboard shortcuts', SHORTCUTS) }));
  }, [alone]);
  if (!desk || alone) return null;

  const on = (s: Stop) => path === s.href || s.under.some((u) => path.startsWith(u));
  const row = (s: Stop, i: number, main: boolean) => {
    const active = on(s);
    const color = colors.topics[i % 6];
    return (
      <Pressy
        key={s.title}
        onPress={() => {
          if (path === s.href) return;
          if (main) router.dismissTo(s.href);
          else router.navigate(s.href);
        }}
        pressScale={0.98}
        accessibilityRole="link"
        accessibilityState={{ selected: active }}
        aria-current={active ? 'page' : undefined}
        accessibilityLabel={s.title}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, minHeight: main ? 52 : 42, paddingRight: space.sm, borderRadius: radius.md, backgroundColor: active ? colors.accentSoft : 'transparent' }}
      >
        <View style={{ width: 44, alignItems: 'center' }}>
          {main ? (
            <View style={{ width: active ? 38 : 30, height: active ? 38 : 30, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? color : colors.surface, borderWidth: 3, borderColor: color }}>
              <Icon name={s.icon} solid size={active ? 20 : 15} color={active ? inkOn(color) : colors.text} />
            </View>
          ) : (
            <Icon name={s.icon} solid={active} size={20} color={active ? colors.text : colors.textSecondary} />
          )}
        </View>
        <Txt variant={main ? 'headline' : 'subhead'} weight={active ? '800' : main ? '700' : '600'} color={active || main ? colors.text : colors.textSecondary}>
          {s.title}
        </Txt>
      </Pressy>
    );
  };
  return (
    <View role="navigation" aria-label="Main" style={{ width: 232 + insets.left, paddingLeft: insets.left, paddingTop: insets.top, backgroundColor: colors.surface, borderRightWidth: 1, borderRightColor: colors.border }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: space.sm, gap: space.md }}>
        <Txt variant="title1" style={{ paddingHorizontal: space.sm, paddingTop: space.sm }}>
          Uplink
        </Txt>
        <View style={{ gap: 4 }}>
          <View style={{ position: 'absolute', left: 19, top: 26, bottom: 26, width: 6, borderRadius: 3, backgroundColor: colors.border }} />
          {MAIN.map((s, i) => row(s, i, true))}
        </View>
        <View style={{ height: 1, backgroundColor: colors.border, marginHorizontal: space.sm }} />
        <View style={{ gap: 2 }}>{MORE.map((s, i) => row(s, i, false))}</View>
        <View style={{ flex: 1 }} />
        {store.accounts.length > 0 && <Pressy onPress={() => path !== '/account' && router.navigate('/account')} pressScale={0.98} accessibilityLabel={account ? `Account, ${account.name}` : 'Open an account'} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, paddingHorizontal: space.xs }}>
          <Avatar name={account?.name} size={32} />
          <Txt variant="subhead" weight="600" numberOfLines={1} style={{ flex: 1 }}>
            {account?.name ?? 'Open an account'}
          </Txt>
        </Pressy>}
        <Pressy onPress={() => showAlert('Keyboard shortcuts', SHORTCUTS)} style={{ paddingHorizontal: space.sm }} accessibilityLabel="Keyboard shortcuts">
          <Txt variant="footnote" tone="secondary" weight="600">
            Keyboard shortcuts: press ?
          </Txt>
        </Pressy>
      </ScrollView>
    </View>
  );
}
