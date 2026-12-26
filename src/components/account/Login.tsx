// Only for devices with accounts from an earlier version: pick one, or carry on
// without one. Everyone else goes straight into the app.

import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccount } from '../../hooks/useAccount';
import { useDesk } from '../../hooks/useDesk';
import { Account, MIN_PASSWORD, passwordProblem } from '../../lib/accounts';
import { space, useTheme } from '../../theme';
import { DrawnMap } from '../DrawnMap';
import { Button, Field, ListGroup, Pressy, Txt } from '../ui';
import { Icon } from '../ui/Icon';
import { Avatar } from './Avatar';
import { RecoveryCode } from './RecoveryCode';

type Page = { at: 'list' } | { at: 'password'; who: Account } | { at: 'forgot'; who: Account } | { at: 'reset'; who: Account };

function Heading({ title, body }: { title: string; body?: string }) {
  return (
    <View style={{ gap: space.xs }}>
      <Txt variant="title1" accessibilityRole="header">
        {title}
      </Txt>
      {body && (
        <Txt variant="callout" tone="secondary">
          {body}
        </Txt>
      )}
    </View>
  );
}

function Password({ who, onForgot }: { who: Account; onForgot: () => void }) {
  const { logIn } = useAccount();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (busy) return;
    if (!password) return setError('Enter your password.');
    setBusy(true);
    const ok = await logIn(who.id, password).catch(() => false);
    if (ok) return;
    setBusy(false);
    setError('That password isn’t right. Try again.');
  };
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Avatar name={who.name} size={48} />
        <Txt variant="title1" accessibilityRole="header" style={{ flex: 1 }}>
          {who.name}
        </Txt>
      </View>
      <Field label="Password" secret autoFocus value={password} onChangeText={(t) => { setPassword(t); setError(null); }} error={error} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
      <Button title="Log in" loading={busy} onPress={submit} />
      <Button kind="tertiary" title="Forgot password?" onPress={onForgot} />
    </View>
  );
}

function Forgot({ who, onOk }: { who: Account; onOk: () => void }) {
  const { checkCode } = useAccount();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await checkCode(who.id, code).catch(() => false);
    setBusy(false);
    if (ok) onOk();
    else setError('That code doesn’t match this account.');
  };
  return (
    <View style={{ gap: space.md }}>
      <Heading title="Use your recovery code" body={`Enter the code you saved when you set the password for ${who.name}. You can then choose a new password.`} />
      <Field label="Recovery code" autoFocus value={code} onChangeText={(t) => { setCode(t); setError(null); }} error={error} placeholder="XXXX-XXXX-XXXX" autoCapitalize="characters" autoCorrect={false} onSubmitEditing={submit} />
      <Button title="Continue" loading={busy} disabled={!code.trim()} onPress={submit} />
      <Txt variant="footnote" tone="secondary">
        No code? The password can’t be reset without it. You can still use Uplink without an account.
      </Txt>
    </View>
  );
}

export function NewPassword({ title, button, onSave }: { title: string; button: string; onSave: (password: string) => Promise<void> }) {
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const e = passwordProblem(password, again);
    setError(e);
    if (e || busy) return;
    setBusy(true);
    await onSave(password).catch(() => setError('The password couldn’t be saved. Try again.'));
    setBusy(false);
  };
  return (
    <View style={{ gap: space.md }}>
      <Heading title={title} />
      <Field label="New password" secret value={password} onChangeText={setPassword} hint={`At least ${MIN_PASSWORD} characters`} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" onSubmitEditing={submit} />
      <Field label="Repeat new password" secret value={again} onChangeText={setAgain} error={error} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" onSubmitEditing={submit} />
      <Button title={button} loading={busy} onPress={submit} />
    </View>
  );
}

export function Login() {
  const { colors } = useTheme();
  const desk = useDesk();
  const { store, guestUsed, logIn, asGuest, setPassword } = useAccount();
  const [page, setPage] = useState<Page>({ at: 'list' });
  const [code, setCode] = useState<{ text: string; done: () => void } | null>(null);
  const [failed, setFailed] = useState(false);
  const showCode = (text: string) => new Promise<void>((done) => setCode({ text, done }));

  const open = async (a: Account) => {
    if (a.password) setPage({ at: 'password', who: a });
    else setFailed(!(await logIn(a.id).catch(() => false)));
  };

  const body = code ? (
    <RecoveryCode code={code.text} done="I’ve saved it" onDone={code.done} />
  ) : page.at === 'password' ? (
    <Password who={page.who} onForgot={() => setPage({ at: 'forgot', who: page.who })} />
  ) : page.at === 'forgot' ? (
    <Forgot who={page.who} onOk={() => setPage({ at: 'reset', who: page.who })} />
  ) : page.at === 'reset' ? (
    <NewPassword
      title={`New password for ${page.who.name}`}
      button="Save and log in"
      onSave={async (p) => {
        const next = await setPassword(page.who.id, p);
        if (next) await showCode(next);
        await logIn(page.who.id, p);
      }}
    />
  ) : (
    <View style={{ gap: space.md }}>
      <Heading title="Log in" body="Choose your account." />
      <ListGroup inset={space.md}>
        {store.accounts.map((a) => (
          <Pressy key={a.id} onPress={() => open(a)} accessibilityLabel={`Log in as ${a.name}`} pressScale={0.99} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, padding: space.sm, paddingHorizontal: space.md }}>
            <Avatar name={a.name} />
            <Txt variant="headline" style={{ flex: 1 }}>
              {a.name}
            </Txt>
            <Icon name={a.password ? 'lock' : 'chevronRight'} size={18} color={colors.textSecondary} />
          </Pressy>
        ))}
      </ListGroup>
      {failed && (
        <Txt variant="footnote" tone="danger">
          That account couldn’t be opened. Try again.
        </Txt>
      )}
    </View>
  );

  const other = !code && (
    <View style={{ gap: space.xs }}>
      {page.at !== 'list' && <Button kind="tertiary" title="Back to log in" onPress={() => setPage({ at: 'list' })} />}
      {page.at === 'list' && <Button kind="tertiary" title={guestUsed ? 'Continue without an account' : 'Use Uplink without an account'} onPress={() => asGuest()} />}
    </View>
  );

  const words = (
    <View style={{ gap: 4 }}>
      <Txt variant="largeTitle">Uplink</Txt>
      <Txt variant="body" tone="secondary">
        Practice for the CCNA 200-301 exam
      </Txt>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.background }}>
      {desk && (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.xxl, borderRightWidth: 1, borderRightColor: colors.border, padding: space.xxxl }}>
          <View style={{ gap: space.xxl }}>
            {words}
            <DrawnMap max={440} />
          </View>
        </View>
      )}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: desk ? 'center' : 'flex-start', padding: space.xl, gap: space.xl, width: '100%', maxWidth: 460, alignSelf: 'center' }}>
          {!desk && words}
          {!desk && <View style={{ height: 6, flexDirection: 'row', gap: 4, marginTop: -space.xs }}>{colors.topics.map((c) => <View key={c} style={{ flex: 1, borderRadius: 3, backgroundColor: c }} />)}</View>}
          {body}
          {other}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
