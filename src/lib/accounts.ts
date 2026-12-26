// Uplink opens without logging in, and progress is saved on the device.
// Accounts are only here for people who made one in an earlier version, so they
// keep their progress. Uplink has no server, so an account is a name, an
// optional password, and its own separate progress file. The password keeps
// other people who share the device out; it doesn't encrypt the file.

import { pbkdf2Async } from '@noble/hashes/pbkdf2';
import { sha256 } from '@noble/hashes/sha2';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';

export const ROUNDS = 12000;
export const MIN_PASSWORD = 8;
export const MAX_NAME = 24;

/** A password or recovery code, stored only as a salted hash. */
export interface Secret {
  salt: string;
  hash: string;
  rounds: number;
}
export interface Space {
  /** Progress database and settings key. */
  db: string;
  settingsKey: string;
}
export interface Account extends Space {
  id: string;
  name: string;
  created: number;
  password?: Secret;
  recovery?: Secret;
}
export interface AccountStore {
  accounts: Account[];
  /** Who is logged in: an account id, 'guest', or nobody. */
  current: string | null;
  guest: Space;
  /** Databases of deleted accounts, waiting to be removed from disk. */
  trash: string[];
}

/** Before accounts existed, everything was stored here, so the guest starts with it. */
export const EMPTY_STORE: AccountStore = { accounts: [], current: null, guest: { db: 'uplink.db', settingsKey: 'uplink.settings.v1' }, trash: [] };

export function parseStore(raw: string | null): AccountStore {
  if (!raw) return EMPTY_STORE;
  try {
    const s = JSON.parse(raw) as AccountStore;
    return Array.isArray(s.accounts) && s.guest?.db ? { ...EMPTY_STORE, ...s } : EMPTY_STORE;
  } catch {
    return EMPTY_STORE;
  }
}

export const spaceFor = (id: string): Space => ({ db: `uplink-${id}.db`, settingsKey: `uplink.settings.v1.${id}` });

export function activeSpace(s: AccountStore): (Space & { account?: Account }) | null {
  // With no accounts on this device there's nothing to log in to.
  if (s.current === 'guest' || !s.accounts.length) return s.guest;
  const account = s.accounts.find((a) => a.id === s.current);
  return account ? { db: account.db, settingsKey: account.settingsKey, account } : null;
}

// ---------- Checks. Each returns what to fix, or null. ----------

export function nameProblem(name: string, accounts: Account[], self?: string): string | null {
  const n = name.trim();
  if (!n) return 'Enter a name.';
  if (n.length > MAX_NAME) return `Use ${MAX_NAME} characters or fewer.`;
  if (accounts.some((a) => a.id !== self && a.name.toLowerCase() === n.toLowerCase())) return 'That name is already used on this device.';
  return null;
}

export function passwordProblem(password: string, again: string): string | null {
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (password !== again) return 'The two passwords don’t match.';
  return null;
}

// ---------- Secrets ----------

export async function makeSecret(text: string, salt: Uint8Array, rounds = ROUNDS): Promise<Secret> {
  return { salt: bytesToHex(salt), rounds, hash: bytesToHex(await pbkdf2Async(sha256, text.normalize('NFKC'), salt, { c: rounds, dkLen: 32 })) };
}

export async function secretMatches(text: string, s: Secret): Promise<boolean> {
  const got = await makeSecret(text, hexToBytes(s.salt), s.rounds);
  let diff = got.hash.length ^ s.hash.length;
  for (let i = 0; i < s.hash.length; i++) diff |= got.hash.charCodeAt(i) ^ s.hash.charCodeAt(i);
  return diff === 0;
}

/** No 0, O, 1, I or L, so it can be copied by hand. */
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** Twelve characters in three groups, such as K7PM-3XQA-RT9W. Needs 12 random bytes. */
export const recoveryCode = (random: Uint8Array): string => [...random.slice(0, 12)].map((b) => CODE[b % CODE.length]).join('').replace(/(.{4})(?=.)/g, '$1-');
/** Ignores case, spaces and dashes in what was typed. */
export const tidyCode = (typed: string): string => typed.toUpperCase().replace(/[^A-Z0-9]/g, '');

// ---------- Changes to the list ----------

/**
 * Adds an account and logs in to it. With `takeGuest`, the progress made
 * without an account moves in, and the guest starts empty. The app no longer
 * offers this. The tests use it to build stores like the ones already saved.
 */
export function addAccount(s: AccountStore, a: { id: string; name: string; created: number; password?: Secret; recovery?: Secret }, takeGuest: boolean): AccountStore {
  const own = takeGuest ? s.guest : spaceFor(a.id);
  return { ...s, accounts: [...s.accounts, { ...a, name: a.name.trim(), ...own }], current: a.id, guest: takeGuest ? spaceFor(`guest-${a.id}`) : s.guest };
}

export const changeAccount = (s: AccountStore, id: string, patch: Partial<Pick<Account, 'name' | 'password' | 'recovery'>>): AccountStore => ({ ...s, accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) });

export function removeAccount(s: AccountStore, id: string): AccountStore {
  const gone = s.accounts.find((a) => a.id === id);
  if (!gone) return s;
  return { ...s, accounts: s.accounts.filter((a) => a.id !== id), current: s.current === id ? null : s.current, trash: [...s.trash, gone.db] };
}
