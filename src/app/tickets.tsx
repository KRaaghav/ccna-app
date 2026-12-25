// Repair tickets: a clipboard of complaints. Each opens a broken network to fix.

import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { LightStatusBar } from '../components/LightStatusBar';
import { TicketList } from '../components/TicketList';
import { Screen, Txt } from '../components/ui';
import { TICKETS } from '../data/tickets';
import { useFocusLoad } from '../hooks/useLoad';
import { getLabsDone, getOpenLabs } from '../lib/db';
import { font, useTheme } from '../theme';

export default function Tickets() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data } = useFocusLoad(async () => ({ done: await getLabsDone(db), open: (await getOpenLabs(db)).ids }));
  const done = data?.done;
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
      <TicketList done={done} open={data?.open} />
    </Screen>
  );
}
