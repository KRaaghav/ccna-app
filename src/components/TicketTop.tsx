import React from 'react';
import { View } from 'react-native';
import { space } from '../theme';
import { Txt } from './ui';

/** The colored tear-off strip across the top of a ticket. */
export function TicketTop({ n, from, closed }: { n: number; from: string; closed: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: closed ? '#0B7F43' : '#C40026', paddingHorizontal: space.md, minHeight: 34 }}>
      <Txt variant="subhead" weight="700" color="#FFFFFF" style={{ flex: 1 }}>
        Ticket {n}, {from}
      </Txt>
      <Txt variant="subhead" weight="800" color="#FFFFFF">
        {closed ? 'Fixed' : 'Open'}
      </Txt>
    </View>
  );
}
