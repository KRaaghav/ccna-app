// Two columns on a wide window, one after the other on a phone.

import React from 'react';
import { View } from 'react-native';
import { useDesk } from '../../hooks/useDesk';
import { space } from '../../theme';

export function Columns({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  const desk = useDesk();
  if (!desk)
    return (
      <>
        {left}
        {right}
      </>
    );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.xxxl }}>
      <View style={{ flex: 1, gap: space.md }}>{left}</View>
      <View style={{ flex: 1, gap: space.md }}>{right}</View>
    </View>
  );
}
