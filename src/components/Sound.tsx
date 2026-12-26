// Keeps the right sound playing for the screen you're on, and the button that turns it on or off.

import { useSegments } from 'expo-router';
import React, { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { useSettings } from '../hooks/useSettings';
import { nudge, playTrack, setAwake } from '../lib/player';
import { quietChoice, trackFor } from '../lib/soundtrack';
import { IconButton } from './ui';

export function SoundKeeper() {
  const { settings } = useSettings();
  const segments = useSegments() as string[];
  const track = trackFor(segments[0], settings);

  useEffect(() => {
    playTrack(track);
  }, [track]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setAwake(s === 'active'));
    const events = ['click', 'touchend', 'keydown'];
    if (Platform.OS === 'web') events.forEach((e) => document.addEventListener(e, nudge, true));
    return () => {
      sub.remove();
      if (Platform.OS === 'web') events.forEach((e) => document.removeEventListener(e, nudge, true));
      playTrack(null);
    };
  }, []);
  return null;
}

/** Sound on or off inside the calm rooms. Turning it on plays rain; the Quiet car also has a train. */
export function QuietSoundButton({ color }: { color: string }) {
  const { settings, update } = useSettings();
  const on = quietChoice(settings) !== 'off';
  return <IconButton icon={on ? 'sound' : 'mute'} solid label={on ? 'Turn sound off' : 'Play rain sounds'} color={color} onPress={() => update({ quietSound: on ? 'off' : 'rain' })} />;
}
