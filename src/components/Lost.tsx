// Shown when an address doesn't lead anywhere.

import { router, Stack } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { space } from '../theme';
import { Mascot } from './Mascot';
import { Button, Screen, Txt } from './ui';

export function Lost() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Page not found' }} />
      <View style={{ alignItems: 'center', gap: space.md, paddingTop: space.xxl }}>
        <Mascot size={140} mood="oops" />
        <Txt variant="largeTitle" center accessibilityRole="header">
          No route to host
        </Txt>
        <Txt variant="body" tone="secondary" center>
          There’s no page at this address. The link may be old, or have a typo.
        </Txt>
        <View style={{ width: 220 }}>
          <Button title="Go to Home" onPress={() => router.replace('/')} />
        </View>
      </View>
    </Screen>
  );
}
