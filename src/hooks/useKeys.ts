// Keyboard shortcuts for the web. Only the screen in front listens, and never
// while you're typing or answering a dialog.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

type Keys = Record<string, () => void>;

export function listen(get: () => Keys): (() => void) | undefined {
  if (Platform.OS !== 'web') return undefined;
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[role=alertdialog], [aria-modal=true]')) return;
    const at = document.activeElement as HTMLElement | null;
    const typing = !!at && (/^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName) || at.isContentEditable);
    if (typing && e.key !== 'Enter') return;
    // Enter and Space already press a focused button. Answer choices are the
    // exception: there Space picks, and Enter checks.
    const role = at?.getAttribute('role');
    if ((e.key === 'Enter' || e.key === ' ') && (role === 'button' || role === 'link' || at?.tagName === 'BUTTON' || (e.key === ' ' && role))) return;
    const run = get()[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!run) return;
    e.preventDefault();
    e.stopPropagation();
    run();
  };
  document.addEventListener('keydown', onKey, true);
  return () => document.removeEventListener('keydown', onKey, true);
}

export function useKeys(keys: Keys) {
  const latest = useRef(keys);
  useEffect(() => {
    latest.current = keys;
  });
  useFocusEffect(useCallback(() => listen(() => latest.current), []));
}
