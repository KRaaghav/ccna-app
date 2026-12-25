// Your account: name, password, logging out and deleting.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Avatar } from '../components/account/Avatar';
import { NewPassword } from '../components/account/Login';
import { RecoveryCode } from '../components/account/RecoveryCode';
import { Button, Field, ListGroup, ListRow, Screen, Txt } from '../components/ui';
import { useAccount } from '../hooks/useAccount';
import { MAX_NAME, nameProblem, secretMatches } from '../lib/accounts';
import { showAlert } from '../lib/alert';
import { resetProgress } from '../lib/db';
import { disableDailyReminder } from '../lib/notifications';
import { space, useTheme } from '../theme';

type Step = 'main' | 'name' | 'check' | 'password' | 'code';
type After = 'password' | 'unlock' | 'delete';

export default function AccountScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { session, store, logOut, rename, setPassword, remove } = useAccount();
  const account = session?.account;
  const [step, setStep] = useState<Step>('main');
  const [after, setAfter] = useState<After>('password');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');

  const leave = async (next?: 'create') => {
    await disableDailyReminder().catch(() => {});
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
    await logOut(next);
  };

  if (!account) {
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.md }}>
          <Avatar size={72} />
          <Txt variant="title2" accessibilityRole="header">
            You’re not logged in
          </Txt>
          <Txt variant="callout" tone="secondary" center>
            Your progress is saved on this device. Create an account to give it a name and a password, or to share this device with someone else.
          </Txt>
        </View>
        <Button title="Create an account" onPress={() => leave('create')} />
        {store.accounts.length > 0 && <Button kind="secondary" title="Log in to another account" onPress={() => leave()} />}
      </Screen>
    );
  }

  const destroy = () =>
    showAlert(`Delete ${account.name}?`, 'This deletes the account and all of its progress from this device. It can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete account',
        style: 'destructive',
        onPress: async () => {
          try {
            await disableDailyReminder().catch(() => {});
            await resetProgress(db);
            if (router.canDismiss()) router.dismissAll();
            router.replace('/');
            await remove(account.id);
          } catch (e) {
            showAlert('The account wasn’t deleted', (e as Error).message);
          }
        },
      },
    ]);
  const go = async (what: After) => {
    if (what === 'delete') {
      setStep('main');
      destroy();
    } else if (what === 'password') setStep('password');
    else {
      await setPassword(account.id, null);
      setStep('main');
    }
  };
  /** Asks for the current password first, when there is one. */
  const guard = (what: After) => {
    if (!account.password) return go(what);
    setAfter(what);
    setText('');
    setError(null);
    setStep('check');
  };
  const back = <Button kind="tertiary" title="Cancel" onPress={() => setStep('main')} />;

  if (step === 'name') {
    const save = async () => {
      const e = nameProblem(text, store.accounts, account.id);
      setError(e);
      if (e) return;
      await rename(account.id, text);
      setStep('main');
    };
    return (
      <Screen>
        <Field label="Name" autoFocus value={text} onChangeText={setText} error={error} maxLength={MAX_NAME} onSubmitEditing={save} />
        <Button title="Save name" onPress={save} />
        {back}
      </Screen>
    );
  }
  if (step === 'check') {
    const check = async () => {
      if (busy) return;
      setBusy(true);
      const ok = await secretMatches(text, account.password!).catch(() => false);
      setBusy(false);
      if (ok) await go(after);
      else setError('That password isn’t right. Try again.');
    };
    return (
      <Screen>
        <Field label="Current password" secret autoFocus value={text} onChangeText={(t) => { setText(t); setError(null); }} error={error} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" onSubmitEditing={check} />
        <Button title="Continue" loading={busy} disabled={!text} onPress={check} />
        {back}
      </Screen>
    );
  }
  if (step === 'password') {
    return (
      <Screen>
        <NewPassword
          title={account.password ? 'Change password' : 'Add a password'}
          button="Save password"
          onSave={async (p) => {
            setCode((await setPassword(account.id, p)) ?? '');
            setStep('code');
          }}
        />
        {back}
      </Screen>
    );
  }
  if (step === 'code') {
    return (
      <Screen>
        <RecoveryCode code={code} done="I’ve saved it" onDone={() => setStep('main')} />
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: space.xs, paddingVertical: space.md }}>
        <Avatar name={account.name} size={72} />
        <Txt variant="title1" accessibilityRole="header">
          {account.name}
        </Txt>
        <Txt variant="footnote" tone="secondary">
          Created {new Date(account.created).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}. Saved on this device.
        </Txt>
      </View>
      <ListGroup>
        <ListRow icon="user" title="Change name" onPress={() => { setText(account.name); setError(null); setStep('name'); }} />
        <ListRow icon="lock" title={account.password ? 'Change password' : 'Add a password'} onPress={() => guard('password')} />
        {account.password && <ListRow icon="unlock" title="Remove password" subtitle="Anyone using this device could open your account" onPress={() => guard('unlock')} />}
      </ListGroup>
      <Button kind="secondary" title="Log out" onPress={() => leave()} />
      <ListGroup>
        <ListRow icon="trash" iconColor={colors.danger} title="Delete account" subtitle="Removes the account and its progress" chevron={false} onPress={() => guard('delete')} />
      </ListGroup>
    </Screen>
  );
}
