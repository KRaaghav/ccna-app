// App settings stored in AsyncStorage, shared through React context.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GearId } from '../lib/locker';
import type { QuietSound } from '../lib/soundtrack';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type ThemePref = 'system' | 'light' | 'dark';

export interface Settings {
  theme: ThemePref;
  examDate: string | null; // "YYYY-MM-DD"
  dailyGoal: number; // questions per day
  hoursPerWeek: number;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  haptics: boolean;
  eli15: boolean;
  /** Quiet music while you study. */
  music: boolean;
  /** What plays in the Quiet car. null follows the music setting. */
  quietSound: QuietSound | null;
  /** Flashcards that work both ways show the answer first. */
  cardsSwapped: boolean;
  onboarded: boolean;
  /** What Pip is wearing. */
  pipHat: GearId | null;
  pipExtra: GearId | null;
  pipHand: GearId | null;
  pipPaint: GearId | null;
  pipPlace: GearId | null;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  examDate: null,
  dailyGoal: 20,
  hoursPerWeek: 5,
  reminderEnabled: false,
  reminderHour: 19,
  reminderMinute: 0,
  haptics: true,
  eli15: false,
  music: true,
  quietSound: null,
  cardsSwapped: false,
  onboarded: false,
  pipHat: null,
  pipExtra: null,
  pipHand: null,
  pipPaint: null,
  pipPlace: null,
};

interface Ctx {
  settings: Settings;
  loaded: boolean;
  update: (patch: Partial<Settings>) => Promise<void>;
}

const SettingsContext = createContext<Ctx | null>(null);

/** `storageKey` is different for each account. Mount with a matching `key` so nothing carries over. */
export function SettingsProvider({ storageKey, children }: { storageKey: string; children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (raw) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) });
      })
      .catch(() => {}) // fall back to defaults
      .finally(() => setLoaded(true));
  }, [storageKey]);

  const update = useCallback(async (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, [storageKey]);

  const value = useMemo(() => ({ settings, loaded, update }), [settings, loaded, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be inside SettingsProvider');
  return ctx;
}
