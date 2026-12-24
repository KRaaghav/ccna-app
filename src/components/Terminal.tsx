// A simulated IOS terminal: scrollback, prompt line, word hints, and Tab / ? / history keys.

import React, { useRef, useState } from 'react';
import { ScrollView, ScrollViewInstance, Text, TextInput, TextInputInstance, View } from 'react-native';
import { useHaptics } from '../hooks/useHaptics';
import { IosSession } from '../lib/ios/cli';
import { TermLine, termBlocks } from '../lib/termBlocks';
import { fontFamilyMono, radius, space, useTheme } from '../theme';
import { Pressy } from './ui';

export type { TermLine };

function Key({ label, onPress, a11y }: { label: string; onPress: () => void; a11y: string }) {
  return (
    <Pressy
      onPress={onPress}
      haptic="selection"
      pressScale={0.92}
      accessibilityLabel={a11y}
      style={{ paddingHorizontal: space.sm, borderRadius: radius.sm, backgroundColor: '#232836', minWidth: 48, alignItems: 'center' }}
    >
      <Text maxFontSizeMultiplier={1.4} style={{ color: '#FFFFFF', fontWeight: '700', fontFamily: fontFamilyMono, fontSize: 15 }}>
        {label}
      </Text>
    </Pressy>
  );
}

export function Terminal({
  session,
  lines,
  setLines,
  onCommand,
  height = 340,
}: {
  session: IosSession;
  lines: TermLine[];
  setLines: (l: TermLine[]) => void;
  /** Called after each command so the parent can re-run lab checks. */
  onCommand?: () => void;
  height?: number;
}) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [input, setInput] = useState('');
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const inputRef = useRef<TextInputInstance>(null);

  const submit = (text = input) => {
    const prompt = session.prompt();
    const output = session.execute(text);
    if (output.some((l) => l.startsWith('% Invalid') || l.startsWith('% Incomplete') || l.startsWith('% Ambiguous'))) haptics.error();
    const next = [...lines, { text: prompt + text, kind: 'input' as const }, ...output.map((t) => ({ text: t, kind: 'output' as const }))].slice(-400);
    setLines(next);
    // "?" keeps what you typed (minus the ?), like real IOS.
    setInput(text.trim().endsWith('?') ? text.replace(/\?\s*$/, '') : '');
    setHistIdx(null);
    onCommand?.();
    requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
  };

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
    .slice(0, 8);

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
                color: l.kind === 'input' ? colors.terminalInput : l.text.startsWith('%') ? colors.terminalError : colors.terminalText,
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
        <Pressy onPress={() => inputRef.current?.focus()} pressScale={1} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 32 }} accessibilityLabel="Focus command input">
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
            keyboardType="ascii-capable"
            returnKeyType="send"
            keyboardAppearance="dark"
            accessibilityLabel={`Command input. Prompt ${session.prompt()}`}
            style={{ flex: 1, minWidth: 0, fontFamily: fontFamilyMono, fontSize: 13, color: colors.terminalInput, padding: 0, margin: 0, minHeight: 28 }}
          />
        </Pressy>
      </ScrollView>
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="always"
        showsHorizontalScrollIndicator={false}
        style={{ borderTopWidth: 1, borderTopColor: '#232836' }}
        contentContainerStyle={{ padding: space.xs, gap: space.xs, alignItems: 'center' }}
      >
        <Key label="⇥" a11y="Tab complete" onPress={() => setInput(session.complete(input))} />
        <Key label="?" a11y="Show help" onPress={() => submit(input + '?')} />
        <Key label="↑" a11y="Previous command" onPress={() => history(-1)} />
        <Key label="↓" a11y="Next command" onPress={() => history(1)} />
        {hints.map((h) => (
          <Pressy
            key={h}
            haptic="selection"
            pressScale={0.94}
            accessibilityLabel={`Insert ${h}`}
            onPress={() => {
              const base = /\s$/.test(input) || !input ? input : input.replace(/\S+$/, '');
              setInput(`${base}${h} `);
              inputRef.current?.focus();
            }}
            style={{ paddingHorizontal: space.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: '#3A4152' }}
          >
            <Text maxFontSizeMultiplier={1.4} style={{ color: colors.terminalText, fontFamily: fontFamilyMono, fontSize: 13 }}>
              {h}
            </Text>
          </Pressy>
        ))}
      </ScrollView>
    </View>
  );
}
