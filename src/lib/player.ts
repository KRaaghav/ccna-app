// Plays one sound at a time, on a loop, and fades between them. All four were
// made for Uplink (scripts/make-music.py and filtered noise). It obeys the
// phone's silent switch, plays along with your own music and stops when you
// leave the app.

import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';
import type { Track } from './soundtrack';

const SOURCES: Record<Track, number> = {
  day: require('../../assets/sounds/day.m4a'),
  night: require('../../assets/sounds/night.m4a'),
  rain: require('../../assets/sounds/rain.wav'),
  train: require('../../assets/sounds/train.wav'),
};
const VOLUME: Record<Track, number> = { day: 0.5, night: 0.7, rain: 0.45, train: 0.45 };
const STEP_MS = 60;
const FADE_MS = 900;

const web = Platform.OS === 'web';
// Browsers on iPhone and iPad don't let a page change the volume.
const canFade = !web || (typeof navigator !== 'undefined' && !/iPad|iPhone|iPod/.test(navigator.userAgent) && !(/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

let wanted: Track | null = null;
let awake = true;
let current: { track: Track; player: AudioPlayer } | null = null;
let fade: ReturnType<typeof setInterval> | null = null;
/** Where each piece had got to, so coming back doesn't start it over. */
const heard: Partial<Record<Track, number>> = {};

function fadeTo(player: AudioPlayer, to: number, then?: () => void) {
  if (fade) clearInterval(fade);
  fade = null;
  if (!canFade) return then?.();
  const from = player.volume;
  let n = 0;
  const steps = Math.round(FADE_MS / STEP_MS);
  fade = setInterval(() => {
    n++;
    try {
      player.volume = Math.max(0, Math.min(1, from + ((to - from) * n) / steps));
    } catch {
      n = steps;
    }
    if (n < steps) return;
    if (fade) clearInterval(fade);
    fade = null;
    then?.();
  }, STEP_MS);
}

function drop() {
  if (!current) return;
  try {
    heard[current.track] = current.player.currentTime;
    current.player.pause();
    current.player.remove();
  } catch {
    // Already gone.
  }
  current = null;
}

function start() {
  if (!wanted || !awake) return;
  try {
    const player = createAudioPlayer(SOURCES[wanted]);
    current = { track: wanted, player };
    player.loop = true;
    if (canFade) player.volume = 0;
    if (heard[wanted]) player.seekTo(heard[wanted]!).catch(() => {});
    player.play();
    fadeTo(player, VOLUME[wanted]);
  } catch {
    // No sound is fine; everything works without it.
  }
}

/** Brings what's playing in line with what should be. */
function settle() {
  const should = awake ? wanted : null;
  if (current && current.track === should) {
    if (!current.player.playing) current.player.play();
    fadeTo(current.player, VOLUME[current.track]);
    return;
  }
  if (!current) return start();
  fadeTo(current.player, 0, () => {
    drop();
    start();
  });
}

let ready: Promise<unknown> | null = null;

export async function playTrack(track: Track | null) {
  if (track === wanted) return;
  wanted = track;
  if (track) {
    ready ??= setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    await ready;
  }
  settle();
}

/** Leaving the app, or hiding its browser tab, stops the sound at once. */
export function setAwake(on: boolean) {
  if (on === awake) return;
  awake = on;
  if (on) settle();
  else {
    if (fade) clearInterval(fade);
    fade = null;
    drop();
  }
}

/** Browsers only allow sound after a click or key press. Call this on each one. */
export function nudge() {
  if (!wanted || !awake) return;
  if (!current) start();
  else if (!current.player.playing) current.player.play();
}
