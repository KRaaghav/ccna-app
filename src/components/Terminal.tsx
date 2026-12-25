// A simulated IOS terminal: scrollback, prompt line, word hints, and labelled
// buttons for what Enter, Tab, ? and the arrow keys do on real equipment.

import React, { useImperativeHandle, useRef, useState } from 'react';
import { Platform, ScrollView, ScrollViewInstance, Text, TextInput, TextInputInstance, View } from 'react-native';
import { IosSession } from '../lib/ios/cli';
import { explainError, whereAmI } from '../lib/labHelp';
import { TermLine, termBlocks } from '../lib/termBlocks';
import { fontFamilyMono, radius, space, useTheme } from '../theme';
import { HowItWorks } from './HowItWorks';
import { Icon, Pressy, Txt } from './ui';

export type { TermLine };

export interface TerminalHandle {
  /** Runs a command as if it had been typed. */
  run: (command: string) => void;
}

/** One terminal button: what it does, and the key that does it on a real device. */
function Key({ label, keyName, onPress, a11y, main, disabled }: { label: string; keyName: string; onPress: () => void; a11y: string; main?: boolean; disabled?: boolean }) {
  const ink = disabled ? '#8E9AAD' : main ? '#14213A' : '#FFFFFF';
  return (
    <Pressy
      onPress={onPress}
      disabled={disabled}
      pressScale={0.95}
      hitSlop={0}
      accessibilityLabel={a11y}
      style={{ flexGrow: 1, flexBasis: main ? '100%' : '46%', minHeight: 48, paddingHorizontal: space.xs, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: disabled ? '#171C28' : main ? '#FFCC1F' : '#2A3142', alignItems: 'center' }}
    >
      <Txt variant="subhead" weight="700" color={ink} center>
        {label}
      </Txt>
      <Txt variant="footnote" color={disabled ? '#8E9AAD' : main ? '#14213A' : '#C9D3DF'} center>
        {keyName}
      </Txt>
    </Pressy>
  );
}

// Notices also start with %, such as a port coming up. Only real problems are red.
const isError = (t: string) => /^% ?[A-Z][a-z]/.test(t) && !/Creating|Generating/.test(t);

/** The words people need most, shown before the rest. */
const COMMON = ['enable', 'show', 'configure', 'interface', 'vlan', 'router', 'ip', 'switchport', 'no'];
const rank = (w: string) => (COMMON.includes(w) ? COMMON.indexOf(w) : COMMON.length);

const KEY_HELP = [
  'Run command: carries out the line you typed. Nothing happens until you run it.',
  'Finish word: type the first few letters, like “conf”, and it fills in the rest.',
  'What can I type: lists every word that fits next, with a short description.',
  'Earlier command and Later command: step through what you already ran, so you can run it again or fix a typo.',
  'Suggested words: tap one to add it to your line. It doesn’t run anything.',
  'Short forms work too. “sh ip int br” is the same as “show ip interface brief”.',
];

export function Terminal({
  session,
  lines,
  setLines,
  onCommand,
  height = 340,
  ref,
}: {
  session: IosSession;
  lines: TermLine[];
  setLines: (l: TermLine[]) => void;
  /** Called after each command so the parent can re-run lab checks. */
  onCommand?: () => void;
  height?: number;
  ref?: React.Ref<TerminalHandle>;
}) {
  const { colors } = useTheme();
  const [input, setInput] = useState('');
  const [tip, setTip] = useState<string | null>(null);
  const place = whereAmI(session.mode);
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const inputRef = useRef<TextInputInstance>(null);

  const submit = (text = input) => {
    const prompt = session.prompt();
    const before = session.mode;
    const output = session.execute(text);
    setTip(explainError(session, text, output, before));
    const next = [...lines, { text: prompt + text, kind: 'input' as const }, ...output.map((t) => ({ text: t, kind: 'output' as const }))].slice(-400);
    setLines(next);
    // "?" keeps what you typed (minus the ?), like real IOS.
    setInput(text.trim().endsWith('?') ? text.replace(/\?\s*$/, '') : '');
    setHistIdx(null);
    onCommand?.();
    requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
  };

  useImperativeHandle(ref, () => ({ run: submit }));

  const history = (dir: -1 | 1) => {
    const h = session.history;
    if (!h.length) return;
    const idx = histIdx === null ? (dir === -1 ? h.length - 1 : null) : histIdx + dir;
    if (idx === null || idx >= h.length) {
      setHistIdx(null);
      setInput('');
      return;
    }
    const clamped = Math.max(0, idx);
    setHistIdx(clamped);
    setInput(h[clamped]);
  };

  const hints = session
    .suggestions(input)
    .filter((h) => !h.startsWith('<') && !/^[A-Z]/.test(h) && h !== input.trim())
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 6);
  const finished = input.trim() ? session.complete(input) : input;
  const canFinish = finished !== input;
  const ran = session.history.length > 0;

  return (
    <View style={{ backgroundColor: colors.terminalBg, borderRadius: radius.lg, overflow: 'hidden' }}>
      <ScrollView
        ref={scroll}
        style={{ height }}
        contentContainerStyle={{ padding: space.sm }}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        accessibilityLabel="Terminal output"
      >
        {termBlocks(lines).map((b, i) => {
          const text = b.lines.map((l, j) => (
            <Text
              key={j}
              selectable
              maxFontSizeMultiplier={1.4}
              style={{
                fontFamily: fontFamilyMono,
                fontSize: 13,
                lineHeight: 18,
                color: l.kind === 'input' ? colors.terminalInput : isError(l.text) ? colors.terminalError : colors.terminalText,
              }}
            >
              {l.text || ' '}
            </Text>
          ));
          return b.wide ? (
            <ScrollView key={i} horizontal indicatorStyle="white" keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ flexDirection: 'column', paddingBottom: space.xs, paddingRight: space.md }}>
              {text}
            </ScrollView>
          ) : (
            <View key={i}>{text}</View>
          );
        })}
        <Pressy onPress={() => inputRef.current?.focus()} pressScale={1} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 32 }} accessibilityLabel="Type a command">
          <Text numberOfLines={1} style={{ flexShrink: 0, fontFamily: fontFamilyMono, fontSize: 13, color: colors.terminalInput }}>{session.prompt()}</Text>
          <TextInput
            ref={inputRef}
            value={input}
            onChangeText={(t) => {
              // Typing "?" runs help immediately, like on a real router.
              if (t.endsWith('?')) submit(t);
              else setInput(t);
            }}
            onSubmitEditing={() => submit()}
            submitBehavior="submit"
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            autoComplete="off"
            onKeyPress={(e) => {
              // On a computer the real keys work. Tab only stays here when it has a word to finish.
              const key = e.nativeEvent.key;
              if (Platform.OS !== 'web' || !(key === 'ArrowUp' || key === 'ArrowDown' || (key === 'Tab' && canFinish))) return;
              e.preventDefault();
              if (key === 'Tab') setInput(finished);
              else history(key === 'ArrowUp' ? -1 : 1);
            }}
            keyboardType="ascii-capable"
            returnKeyType="send"
            keyboardAppearance="dark"
            placeholder="Tap here to type"
            placeholderTextColor="#75839A"
            accessibilityLabel={`Command input. Prompt ${session.prompt()}`}
            style={{ flex: 1, minWidth: 0, fontFamily: fontFamilyMono, fontSize: 13, color: colors.terminalInput, padding: 0, margin: 0, minHeight: 28 }}
          />
        </Pressy>
      </ScrollView>
      {/* Where you are in plain words, or what to try after a mistake. */}
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.sm, paddingVertical: 8, backgroundColor: tip ? '#5A3A00' : '#1C2433' }}>
        <Icon name={tip ? 'bulb' : 'info'} solid size={18} color={tip ? '#FFCC1F' : '#9FB4D0'} />
        <Txt variant="footnote" color="#FFFFFF" style={{ flex: 1 }}>
          {tip ?? `${place.title}. ${place.tip}`}
        </Txt>
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: '#232836', padding: space.sm, gap: space.sm }}>
        <View style={{ gap: 6, minHeight: 78 }}>
          <Txt variant="footnote" weight="700" color="#C9D3DF">
            {hints.length ? 'Suggested words. Tap one to add it to your line:' : 'No suggestions for this line. Run it, or tap “What can I type”.'}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
            {hints.map((h) => (
              <Pressy
                key={h}
                pressScale={0.94}
                hitSlop={0}
                accessibilityLabel={`Add the word ${h}`}
                onPress={() => {
                  const base = /\s$/.test(input) || !input ? input : input.replace(/\S+$/, '');
                  setInput(`${base}${h} `);
                  inputRef.current?.focus();
                }}
                style={{ paddingHorizontal: space.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: '#5B6780' }}
              >
                <Text maxFontSizeMultiplier={1.4} style={{ color: colors.terminalText, fontFamily: fontFamilyMono, fontSize: 13 }}>
                  {h}
                </Text>
              </Pressy>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          <Key label="Run command" keyName="Enter key" a11y="Run command" onPress={() => submit()} main disabled={!input.trim()} />
          <Key label="Finish word" keyName="Tab key" a11y="Finish word" onPress={() => setInput(finished)} disabled={!canFinish} />
          <Key label="What can I type" keyName="? key" a11y="What can I type" onPress={() => submit(input + '?')} />
          <Key label="Earlier command" keyName="Up arrow" a11y="Earlier command" onPress={() => history(-1)} disabled={!ran} />
          <Key label="Later command" keyName="Down arrow" a11y="Later command" onPress={() => history(1)} disabled={histIdx === null} />
        </View>
        <HowItWorks title="What these buttons do" ink="#FFFFFF" points={KEY_HELP} />
      </View>
    </View>
  );
}
