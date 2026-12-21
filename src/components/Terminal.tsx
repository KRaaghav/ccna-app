// A fake IOS terminal: scrollback, a prompt line, hint chips, and Tab / ? / history keys.

import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, Text, TextInput, TextInputInstance, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { IosSession } from '../lib/ios/cli';
import { radius, space } from '../lib/theme';

export interface TermLine {
  text: string;
  kind: 'input' | 'output';
}

function Key({ label, onPress, a11y }: { label: string; onPress: () => void; a11y: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: radius.sm,
        backgroundColor: pressed ? colors.accent : colors.cardAlt,
        minWidth: 44,
        alignItems: 'center',
      })}
    >
      <Text maxFontSizeMultiplier={1.4} style={{ color: colors.text, fontWeight: '700', fontFamily: 'Menlo' }}>
        {label}
      </Text>
    </Pressable>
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
  const [input, setInput] = useState('');
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const inputRef = useRef<TextInputInstance>(null);

  const submit = (text = input) => {
    const prompt = session.prompt();
    const output = session.execute(text);
    const echo: TermLine = { text: prompt + text, kind: 'input' };
    const next = [...lines, echo, ...output.map((t) => ({ text: t, kind: 'output' as const }))].slice(-400);
    setLines(next);
    // "?" keeps what you typed (minus the ?) so you can carry on, like real IOS.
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

  const hints = session.suggestions(input);

  return (
    <View style={{ backgroundColor: colors.terminalBg, borderRadius: radius.md, overflow: 'hidden' }}>
      <ScrollView
        ref={scroll}
        style={{ height }}
        contentContainerStyle={{ padding: space.md }}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        accessibilityLabel="Terminal output"
      >
        {lines.map((l, i) => (
          <Text
            key={i}
            selectable
            maxFontSizeMultiplier={1.4}
            style={{
              fontFamily: 'Menlo',
              fontSize: 13,
              lineHeight: 18,
              color: l.kind === 'input' ? '#FFFFFF' : l.text.startsWith('%') ? '#FF9B8F' : colors.terminalText,
            }}
          >
            {l.text || ' '}
          </Text>
        ))}
        <Pressable onPress={() => inputRef.current?.focus()} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontFamily: 'Menlo', fontSize: 13, color: '#FFFFFF' }}>{session.prompt()}</Text>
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
            accessibilityLabel={`Command input. Prompt ${session.prompt()}`}
            style={{ flex: 1, fontFamily: 'Menlo', fontSize: 13, color: '#FFFFFF', padding: 0, margin: 0, minHeight: 20 }}
          />
        </Pressable>
      </ScrollView>
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="always"
        showsHorizontalScrollIndicator={false}
        style={{ borderTopWidth: 1, borderTopColor: '#222833' }}
        contentContainerStyle={{ padding: space.sm, gap: space.sm, alignItems: 'center' }}
      >
        <Key label="⇥" a11y="Tab complete" onPress={() => setInput(session.complete(input))} />
        <Key label="?" a11y="Help" onPress={() => submit(input + '?')} />
        <Key label="↑" a11y="Previous command" onPress={() => history(-1)} />
        <Key label="↓" a11y="Next command" onPress={() => history(1)} />
        {hints
          .filter((h) => !h.startsWith('<') && !/^[A-Z]/.test(h) && h !== input.trim())
          .slice(0, 8)
          .map((h) => (
            <Pressable
              key={h}
              accessibilityRole="button"
              accessibilityLabel={`Insert ${h}`}
              onPress={() => {
                const base = /\s$/.test(input) || !input ? input : input.replace(/\S+$/, '');
                setInput(`${base}${h} `);
                inputRef.current?.focus();
              }}
              style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: '#3A4152' }}
            >
              <Text maxFontSizeMultiplier={1.4} style={{ color: colors.terminalText, fontFamily: 'Menlo', fontSize: 12 }}>
                {h}
              </Text>
            </Pressable>
          ))}
      </ScrollView>
    </View>
  );
}
