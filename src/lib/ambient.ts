// Background sound for the Quiet car. Both loops were made for Uplink, from
// filtered noise. It stays off until you turn it on, obeys the phone's silent
// switch and plays along with your own music.

import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

export type Ambient = 'rain' | 'train';
const SOURCES: Record<Ambient, number> = {
  rain: require('../../assets/sounds/rain.wav'),
  train: require('../../assets/sounds/train.wav'),
};

let player: AudioPlayer | null = null;
let turn = 0;

export function stopAmbient() {
  turn++;
  try {
    player?.pause();
    player?.remove();
  } catch {
    // Already gone.
  }
  player = null;
}

export async function playAmbient(kind: Ambient) {
  stopAmbient();
  const mine = turn;
  try {
    await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
    if (mine !== turn) return;
    player = createAudioPlayer(SOURCES[kind]);
    player.loop = true;
    player.volume = 0.45;
    player.play();
  } catch {
    // No sound is fine; the Quiet car works without it.
  }
}
