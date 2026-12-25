// The first screen: log in, create an account, or carry on without one.

import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccount } from '../../hooks/useAccount';
import { useDesk } from '../../hooks/useDesk';
import { Account, MAX_NAME, MIN_PASSWORD, nameProblem, passwordProblem } from '../../lib/accounts';
import { space, useTheme } from '../../theme';
import { InstallTip } from '../InstallTip';
import { DrawnMap } from '../DrawnMap';
import { Button, Field, ListGroup, Pressy, Toggle, Txt } from '../ui';
import { Icon } from '../ui/Icon';
import { Avatar } from './Avatar';
import { RecoveryCode } from './RecoveryCode';

type Page = { at: 'list' } | { at: 'create' } | { at: 'password'; who: Account } | { at: 'forgot'; who: Account } | { at: 'reset'; who: Account };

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

function Create({ onCode }: { onCode: (code: string) => Promise<void> }) {
  const { store, guestUsed, create } = useAccount();
  const [name, setName] = useState('');
  const [locked, setLocked] = useState(false);
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [take, setTake] = useState(true);
  const [errors, setErrors] = useState<{ name?: string | null; password?: string | null }>({});
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const e = { name: nameProblem(name, store.accounts), password: locked ? passwordProblem(password, again) : null };
    setErrors(e);
    if (e.name || e.password || busy) return;
    setBusy(true);
    try {
      await create(name, locked ? password : null, guestUsed && take, onCode);
    } catch {
      setErrors({ name: 'The account couldn’t be saved. Check that this device has free space and try again.' });
      setBusy(false);
    }
  };
  const short = errors.password?.startsWith('Use');
  return (
    <View style={{ gap: space.md }}>
      <Heading title="Create an account" body="Your account and progress stay on this device. You don’t need an email address." />
      <Field label="Name" value={name} onChangeText={setName} error={errors.name} maxLength={MAX_NAME} autoCapitalize="words" autoComplete="username" textContentType="username" returnKeyType="next" onSubmitEditing={submit} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Txt variant="subhead" weight="600">
            Use a password
          </Txt>
          <Txt variant="footnote" tone="secondary">
            Only needed if other people use this device
          </Txt>
        </View>
        <Toggle label="Use a password" value={locked} onValueChange={setLocked} />
      </View>
      {locked && (
        <>
          <Field label="Password" secret value={password} onChangeText={setPassword} hint={`At least ${MIN_PASSWORD} characters`} error={short ? errors.password : null} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" onSubmitEditing={submit} />
          <Field label="Repeat password" secret value={again} onChangeText={setAgain} error={short ? null : errors.password} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" onSubmitEditing={submit} />
        </>
      )}
      {guestUsed && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Txt variant="subhead" weight="600">
              Keep my progress
            </Txt>
            <Txt variant="footnote" tone="secondary">
              Moves what you’ve done so far without an account into this one
            </Txt>
          </View>
          <Toggle label="Keep my progress" value={take} onValueChange={setTake} />
        </View>
      )}
      <Button title="Create account" loading={busy} onPress={submit} />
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
        No code? The password can’t be reset without it. You can still create a new account.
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
  const { store, guestUsed, start, logIn, asGuest, setPassword } = useAccount();
  const [page, setPage] = useState<Page>({ at: start === 'create' || !store.accounts.length ? 'create' : 'list' });
  const [code, setCode] = useState<{ text: string; done: () => void } | null>(null);
  const [failed, setFailed] = useState(false);
  const showCode = (text: string) => new Promise<void>((done) => setCode({ text, done }));
  const home = (): Page => ({ at: store.accounts.length ? 'list' : 'create' });

  const open = async (a: Account) => {
    if (a.password) setPage({ at: 'password', who: a });
    else setFailed(!(await logIn(a.id).catch(() => false)));
  };

  const body = code ? (
    <RecoveryCode code={code.text} done="I’ve saved it" onDone={code.done} />
  ) : page.at === 'create' ? (
    <Create onCode={showCode} />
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
      <Button kind="secondary" title="Create an account" onPress={() => setPage({ at: 'create' })} />
    </View>
  );

  const other = !code && (
    <View style={{ gap: space.xs }}>
      {(page.at !== home().at || page.at === 'reset') && <Button kind="tertiary" title={store.accounts.length ? 'Back to log in' : 'Back'} onPress={() => setPage(home())} />}
      {(page.at === 'create' || page.at === 'list') && <Button kind="tertiary" title={guestUsed ? 'Continue without an account' : 'Try it without an account'} onPress={() => asGuest()} />}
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
          {!code && <InstallTip />}
          {body}
          {other}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
