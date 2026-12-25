// Keeps the right sound playing for the screen you're on, and the buttons that turn it off.

import { useGlobalSearchParams, useSegments } from 'expo-router';
import React, { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { useSettings } from '../hooks/useSettings';
import { nudge, playTrack, setAwake } from '../lib/player';
import { quietChoice, trackFor } from '../lib/soundtrack';
import { IconButton } from './ui';

export function SoundKeeper() {
  const { settings } = useSettings();
  const segments = useSegments() as string[];
  const { mode } = useGlobalSearchParams<{ mode?: string }>();
  // The intro is quiet until it's done, so nothing plays before you know what the app is.
  const track = settings.onboarded ? trackFor({ route: segments[0], mode }, settings) : null;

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

/** Music on or off, for the top of Home. */
export function MusicButton({ color }: { color: string }) {
  const { settings, update } = useSettings();
  return <IconButton icon={settings.music ? 'music' : 'mute'} solid label={settings.music ? 'Turn music off' : 'Turn music on'} color={color} onPress={() => update({ music: !settings.music })} />;
}

/** Sound on or off inside the calm rooms. Turning it back on brings back music; rain and train are chosen in the Quiet car. */
export function QuietSoundButton({ color }: { color: string }) {
  const { settings, update } = useSettings();
  const on = quietChoice(settings) !== 'off';
  return <IconButton icon={on ? 'music' : 'mute'} solid label={on ? 'Turn sound off' : 'Turn sound on'} color={color} onPress={() => update({ quietSound: on ? 'off' : 'music' })} />;
}
