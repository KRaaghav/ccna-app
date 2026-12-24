// Repair tickets: a clipboard of complaints. Each opens a broken network to fix.

import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { LightStatusBar } from '../components/LightStatusBar';
import { TicketTop } from '../components/TicketTop';
import { Pressy, Screen, SkeletonScreen, Txt } from '../components/ui';
import { TICKETS } from '../data/tickets';
import { useFocusLoad } from '../hooks/useLoad';
import { getLabsDone } from '../lib/db';
import { enter, font, space, useTheme } from '../theme';

const LEVEL = ['', 'Quick fix', 'Needs a closer look', 'Tricky'];

export default function Tickets() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data: done } = useFocusLoad(() => getLabsDone(db));
  const fixed = done ? TICKETS.filter((t) => done.has(t.id)).length : 0;
  return (
    <Screen background={colors.rack}>
      <LightStatusBar />
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.rack }, headerTintColor: colors.onRack, headerTitleStyle: { color: colors.onRack, fontFamily: font.black } }} />
      <View style={{ gap: 4 }}>
        <Txt variant="title2" color={colors.onRack}>
          {fixed === TICKETS.length ? 'Every ticket is closed' : `${TICKETS.length - fixed} open ticket${TICKETS.length - fixed === 1 ? '' : 's'}`}
        </Txt>
        <Txt variant="callout" color={colors.onRack}>
          These networks are already set up, and something is wrong. Look around with show commands, find the cause and fix it.
        </Txt>
      </View>
      {!done ? (
        <SkeletonScreen rows={5} />
      ) : (
        TICKETS.map((t, i) => {
          const closed = done.has(t.id);
          return (
            <Animated.View key={t.id} entering={enter(i)}>
              <Pressy
                onPress={() => router.push({ pathname: '/labs/[id]', params: { id: t.id } })}
                haptic="medium"
                pressScale={0.985}
                sink={2}
                accessibilityLabel={`Ticket ${i + 1}, ${t.title}. ${t.ticket.from} says: ${t.ticket.says} ${closed ? 'Fixed.' : LEVEL[t.difficulty]}`}
                style={{ alignItems: 'stretch', justifyContent: 'flex-start', borderRadius: 6, backgroundColor: colors.plate, overflow: 'hidden' }}
              >
                <TicketTop n={i + 1} from={t.ticket.from} closed={closed} />
                <View style={{ padding: space.md, paddingTop: space.sm, gap: 6 }}>
                  <Txt variant="title3" color={colors.plateInk}>
                    {t.title}
                  </Txt>
                  <Txt variant="callout" color={colors.plateInk}>
                    “{t.ticket.says}”
                  </Txt>
                  <Txt variant="footnote" weight="700" color={colors.plateMuted}>
                    {LEVEL[t.difficulty]}
                  </Txt>
                </View>
              </Pressy>
            </Animated.View>
          );
        })
      )}
    </Screen>
  );
}
