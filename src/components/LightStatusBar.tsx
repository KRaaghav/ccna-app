// White status bar text for screens with a dark top, only while they're showing.

import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';

export function LightStatusBar() {
  return useIsFocused() ? <StatusBar style="light" /> : null;
}
