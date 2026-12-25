// Who is logged in on this device, and everything that changes it.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { deleteDatabaseAsync } from 'expo-sqlite';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Account, AccountStore, activeSpace, addAccount, changeAccount, EMPTY_STORE, makeSecret, parseStore, recoveryCode, removeAccount, secretMatches, Space, tidyCode } from '../lib/accounts';

const KEY = 'uplink.accounts.v1';

interface Ctx {
  store: AccountStore;
  loaded: boolean;
  /** The open progress file and its account. Null means the login screen. */
  session: (Space & { account?: Account }) | null;
  /** Progress was made on this device without an account. */
  guestUsed: boolean;
  /** Which login page to open first after logging out. */
  start: 'create' | null;
  /** Creates and logs in. Returns the recovery code when there's a password. */
  create: (name: string, password: string | null, takeGuest: boolean, onCode: (code: string) => Promise<void>) => Promise<void>;
  logIn: (id: string, password?: string) => Promise<boolean>;
  asGuest: () => Promise<void>;
  logOut: (next?: 'create') => Promise<void>;
  rename: (id: string, name: string) => Promise<void>;
  /** Sets or changes the password and returns a new recovery code. Null removes it. */
  setPassword: (id: string, password: string | null) => Promise<string | null>;
  checkCode: (id: string, code: string) => Promise<boolean>;
  remove: (id: string) => Promise<void>;
}

const AccountContext = createContext<Ctx | null>(null);

async function lock(password: string) {
  const code = recoveryCode(Crypto.getRandomBytes(12));
  return { password: await makeSecret(password, Crypto.getRandomBytes(16)), recovery: await makeSecret(tidyCode(code), Crypto.getRandomBytes(16)), code };
}

const wasUsed = async (s: AccountStore): Promise<boolean> => {
  const raw = await AsyncStorage.getItem(s.guest.settingsKey).catch(() => null);
  return !!raw && raw.includes('"onboarded":true');
};

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<AccountStore>(EMPTY_STORE);
  const [loaded, setLoaded] = useState(false);
  const [guestUsed, setGuestUsed] = useState(false);
  const [start, setStart] = useState<'create' | null>(null);
  const latest = useRef(store);

  useEffect(() => {
    (async () => {
      let s = parseStore(await AsyncStorage.getItem(KEY).catch(() => null));
      setGuestUsed(await wasUsed(s));
      // Nothing has these files open yet, so finish deleting them now.
      const left: string[] = [];
      for (const db of s.trash) await deleteDatabaseAsync(db).catch(() => left.push(db));
      if (left.length !== s.trash.length) {
        s = { ...s, trash: left };
        await AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
      }
      latest.current = s;
      setStore(s);
      setLoaded(true);
    })();
  }, []);

  const value = useMemo<Ctx>(() => {
    const save = async (next: AccountStore) => {
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      latest.current = next;
      setStore(next);
      setGuestUsed(await wasUsed(next));
    };
    const find = (id: string) => latest.current.accounts.find((a) => a.id === id);
    return {
      store,
      loaded,
      session: activeSpace(store),
      guestUsed,
      start,
      create: async (name, password, takeGuest, onCode) => {
        const made = password ? await lock(password) : null;
        if (made) await onCode(made.code);
        const id = Crypto.randomUUID().slice(0, 8);
        await save(addAccount(latest.current, { id, name, created: Date.now(), ...(made ? { password: made.password, recovery: made.recovery } : {}) }, takeGuest));
        setStart(null);
      },
      logIn: async (id, password) => {
        const a = find(id);
        if (!a || (a.password && !(password && (await secretMatches(password, a.password))))) return false;
        await save({ ...latest.current, current: id });
        setStart(null);
        return true;
      },
      asGuest: async () => {
        await save({ ...latest.current, current: 'guest' });
        setStart(null);
      },
      logOut: async (next) => {
        setStart(next ?? null);
        await save({ ...latest.current, current: null });
      },
      rename: (id, name) => save(changeAccount(latest.current, id, { name: name.trim() })),
      setPassword: async (id, password) => {
        const made = password ? await lock(password) : null;
        await save(changeAccount(latest.current, id, { password: made?.password, recovery: made?.recovery }));
        return made?.code ?? null;
      },
      checkCode: async (id, code) => {
        const r = find(id)?.recovery;
        return !!r && secretMatches(tidyCode(code), r);
      },
      remove: async (id) => {
        const a = find(id);
        await save(removeAccount(latest.current, id));
        if (a) await AsyncStorage.removeItem(a.settingsKey).catch(() => {});
      },
    };
  }, [store, loaded, guestUsed, start]);
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): Ctx {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be inside AccountProvider');
  return ctx;
}
