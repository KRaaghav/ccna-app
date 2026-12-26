// Browser-only setup: offline support, and a reload when the browser database
// needs it. Does nothing on a phone.

import { Platform } from 'react-native';

/** False when the browser won't let the app save files, as in a private window. */
export async function canSave(): Promise<boolean> {
  if (Platform.OS !== 'web') return true;
  try {
    const folder = await globalThis.navigator.storage.getDirectory();
    await folder.getFileHandle('uplink-check', { create: true });
    return true;
  } catch {
    return false;
  }
}

/**
 * Starts the service worker in the finished web app. If the host didn't send
 * the headers the database needs, the worker adds them, which takes one reload.
 * Resolves to false when that reload is on its way.
 */
export async function startWebApp(): Promise<boolean> {
  if (Platform.OS !== 'web' || __DEV__ || !globalThis.navigator?.serviceWorker) return true;
  // Asks the browser not to clear saved progress when space runs low.
  globalThis.navigator.storage?.persist?.().catch(() => {});
  const ready = globalThis.navigator.serviceWorker.register(`${process.env.EXPO_BASE_URL ?? ''}/sw.js`).then(() => globalThis.navigator.serviceWorker.ready);
  if (globalThis.crossOriginIsolated) {
    ready.catch(() => {});
    return true;
  }
  try {
    if (sessionStorage.getItem('uplink.isolated')) return true; // Already tried once.
    sessionStorage.setItem('uplink.isolated', '1');
    await ready;
    globalThis.location.reload();
    return false;
  } catch {
    return true;
  }
}
