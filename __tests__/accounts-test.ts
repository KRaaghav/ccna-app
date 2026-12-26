import { AccountStore, activeSpace, addAccount, changeAccount, EMPTY_STORE, makeSecret, nameProblem, parseStore, passwordProblem, recoveryCode, removeAccount, secretMatches, tidyCode } from '../src/lib/accounts';

const salt = (n: number) => new Uint8Array(16).fill(n);
const add = (s: AccountStore, id: string, take = false) => addAccount(s, { id, name: id, created: 1 }, take);

describe('accounts on this device', () => {
  it('keeps the progress of people who used Uplink before accounts existed', () => {
    expect(EMPTY_STORE.guest).toEqual({ db: 'uplink.db', settingsKey: 'uplink.settings.v1' });
    const s = add(EMPTY_STORE, 'ana', true);
    expect(activeSpace(s)).toMatchObject({ db: 'uplink.db', settingsKey: 'uplink.settings.v1' });
    expect(s.guest.db).not.toBe('uplink.db'); // the guest starts empty afterwards
  });

  it('opens without a login unless this device already has accounts', () => {
    expect(activeSpace(EMPTY_STORE)).toEqual(EMPTY_STORE.guest);
    const one = add(EMPTY_STORE, 'ana');
    expect(activeSpace({ ...one, current: null })).toBeNull();
    expect(activeSpace(removeAccount(one, 'ana'))).toEqual(EMPTY_STORE.guest);
  });

  it('never lets two accounts share a progress file', () => {
    let s = add(EMPTY_STORE, 'ana', true);
    s = add(s, 'ben');
    s = add({ ...s, current: 'guest' }, 'cy', true);
    s = add(s, 'di', true);
    const dbs = [...s.accounts.map((a) => a.db), s.guest.db];
    const keys = [...s.accounts.map((a) => a.settingsKey), s.guest.settingsKey];
    expect(new Set(dbs).size).toBe(5);
    expect(new Set(keys).size).toBe(5);
  });

  it('logs out and deletes without touching anyone else', () => {
    const two = add(add(EMPTY_STORE, 'ana', true), 'ben');
    expect(activeSpace({ ...two, current: null })).toBeNull();
    const one = removeAccount(two, 'ben');
    expect(one.current).toBeNull();
    expect(one.accounts.map((a) => a.id)).toEqual(['ana']);
    expect(one.trash).toEqual(['uplink-ben.db']);
  });

  it('checks passwords and stores only hashes', async () => {
    const s = await makeSecret('Copper-Lantern-92', salt(7), 50);
    expect(JSON.stringify(s)).not.toContain('Copper');
    expect(await secretMatches('Copper-Lantern-92', s)).toBe(true);
    expect(await secretMatches('copper-lantern-92', s)).toBe(false);
    expect(await secretMatches('', s)).toBe(false);
    expect((await makeSecret('Copper-Lantern-92', salt(8), 50)).hash).not.toBe(s.hash);
  });

  it('accepts a recovery code however it is typed', async () => {
    const code = recoveryCode(Uint8Array.from({ length: 12 }, (_, i) => i * 21));
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
    const s = await makeSecret(tidyCode(code), salt(3), 50);
    expect(await secretMatches(tidyCode(` ${code.toLowerCase().replace(/-/g, ' ')} `), s)).toBe(true);
  });

  it('explains what to fix', () => {
    const { accounts } = add(EMPTY_STORE, 'Ana');
    expect(nameProblem('  ', accounts)).toBe('Enter a name.');
    expect(nameProblem('ana ', accounts)).toMatch(/already used/);
    expect(nameProblem('ana', accounts, 'Ana')).toBeNull(); // keeping your own name
    expect(passwordProblem('short', 'short')).toMatch(/at least 8/);
    expect(passwordProblem('longenough', 'different1')).toMatch(/don’t match/);
    expect(passwordProblem('longenough', 'longenough')).toBeNull();
  });

  it('survives damaged storage', () => {
    expect(parseStore('{oops')).toEqual(EMPTY_STORE);
    expect(parseStore('{}')).toEqual(EMPTY_STORE);
    const s = changeAccount(add(EMPTY_STORE, 'ana'), 'ana', { name: 'Ana B' });
    expect(parseStore(JSON.stringify(s)).accounts[0].name).toBe('Ana B');
  });
});
