// The repair tickets as paper slips. Each opens a broken network to fix.

import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { TICKETS } from '../data/tickets';
import { enter, space, useTheme } from '../theme';
import { TicketTop } from './TicketTop';
import { Columns, Pressy, SkeletonScreen, Txt } from './ui';

const LEVEL = ['', 'Quick fix', 'Needs a closer look', 'Tricky'];

export function TicketList({ done, open }: { done?: Set<string>; open?: Set<string> }) {
  const { colors } = useTheme();
  if (!done || !open) return <SkeletonScreen rows={5} />;
  const slips = TICKETS.map((t, i) => {
          const closed = done.has(t.id);
          const started = open.has(t.id);
          return (
            <Animated.View key={t.id} entering={enter(i)}>
              <Pressy
                onPress={() => router.push({ pathname: '/labs/[id]', params: { id: t.id } })}
                pressScale={0.985}
                sink={2}
                accessibilityLabel={`Ticket ${i + 1}, ${t.title}. ${t.ticket.from} says: ${t.ticket.says} ${closed ? 'Fixed.' : LEVEL[t.difficulty]}${started ? '. Started, not finished.' : ''}`}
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
                    {LEVEL[t.difficulty]}{started ? '. Started, not finished' : ''}
                  </Txt>
                </View>
              </Pressy>
            </Animated.View>
          );
        });
  const half = Math.ceil(slips.length / 2);
  return <Columns left={slips.slice(0, half)} right={slips.slice(half)} />;
}
