// "Ask Pip" chat. Pip answers right here: with the AI server when it's set up,
// and from Uplink's own study material otherwise (offline, no account needed).
// Messages live only in memory for this visit.

import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, ScrollViewInstance, TextInput, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mascot } from '../components/Mascot';
import { Button, Chip, Icon, IconButton, Pressy, Toggle, Txt } from '../components/ui';
import { topicById } from '../data/blueprint';
import { useHaptics } from '../hooks/useHaptics';
import { useSettings } from '../hooks/useSettings';
import { aiConfigured, askTutor } from '../lib/ai';
import { newPipMemory, pipAnswer, PipMood, PipReply } from '../lib/pip';
import { GUTTER, radius, space, type, useTheme } from '../theme';
import { fontFamilyMono } from '../theme/typography';

const STARTERS = ['Quiz me', 'What is a VLAN?', 'TCP vs UDP', 'What port does SSH use?', 'What can you do?', 'Tell me a joke'];

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  /** Study topic Pip suggests opening. */
  topicId?: string;
  mood?: PipMood;
  chips?: string[];
  action?: PipReply['action'];
}

/** Shows `code` spans (IOS commands) in a monospace font instead of raw backticks. */
function withCode(text: string, color: string) {
  return text.split(/`([^`\n]+)`/).map((part, i) =>
    i % 2 ? (
      <Txt key={i} variant="body" color={color} style={{ fontFamily: fontFamilyMono, fontSize: 15 }}>
        {part}
      </Txt>
    ) : (
      part
    ),
  );
}

/** Three dots that hop while Pip is thinking. */
function TypingDots() {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 5, paddingVertical: 6, paddingHorizontal: 2 }}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} delay={i * 150} color={colors.textTertiary} />
      ))}
    </View>
  );
}

function Dot({ delay, color }: { delay: number; color: string }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (!reduce) y.set(withDelay(delay, withRepeat(withSequence(withTiming(-5, { duration: 250 }), withTiming(0, { duration: 250 }), withTiming(0, { duration: 300 })), -1)));
  }, [y, delay, reduce]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }, style]} />;
}

export default function Tutor() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const insets = useSafeAreaInsets();
  const { settings, update } = useSettings();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  // Pip's short-term memory for this chat (follow-ups, quizzes, no repeated phrases).
  const memory = useRef(newPipMemory());

  const send = async (text = input) => {
    const content = text.trim();
    if (!content || loading) return;
    haptics.tap();
    const next: Msg[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setLoading(true);
    let reply: Msg;
    if (aiConfigured()) {
      try {
        reply = { role: 'assistant', content: await askTutor(next.map(({ role, content: c }) => ({ role, content: c })), settings.eli15) };
      } catch {
        // AI is offline, busy or over today's limit: Pip still answers from the study material.
        const r = pipAnswer(content, memory.current);
        reply = { role: 'assistant', content: `(I can’t reach the internet right now, so this is from my offline notes.)\n\n${r.text}`, topicId: r.topicId, mood: r.mood, chips: r.chips, action: r.action };
      }
    } else {
      // A tiny pause so Pip feels like it's thinking rather than instant.
      await new Promise((r) => setTimeout(r, 400 + Math.random() * 500));
      const r = pipAnswer(content, memory.current);
      reply = { role: 'assistant', content: r.text, topicId: r.topicId, mood: r.mood, chips: r.chips, action: r.action };
    }
    setMessages([...next, reply]);
    setLoading(false);
  };

  // Opened with a question (e.g. from "Ask Pip" after a quiz answer): ask it right away.
  const asked = useRef(false);
  useEffect(() => {
    if (q && !asked.current) {
      asked.current = true;
      send(q);
    }
    // Only on first open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 44}>
        {aiConfigured() && (
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER, minHeight: 52, gap: space.xs }}>
            <Txt variant="subhead" style={{ flex: 1 }}>
              Explain like I’m 15
            </Txt>
            <Toggle label="Explain like I’m 15" value={settings.eli15} onValueChange={(v) => update({ eli15: v })} />
          </View>
        )}
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ padding: GUTTER, gap: space.sm }}
          onContentSizeChange={() => {
            if (messages.length) scroll.current?.scrollToEnd({ animated: true });
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {messages.length === 0 && (
            <Animated.View entering={FadeInDown} style={{ gap: space.md }}>
              <View style={{ marginHorizontal: -GUTTER, marginTop: -GUTTER, backgroundColor: colors.cta, padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <Mascot size={104} mood="happy" />
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt variant="title1" color={colors.onCta} accessibilityRole="header">
                    Hi, I’m Pip
                  </Txt>
                  <Txt variant="callout" color={colors.onCta}>
                    Ask me about any topic, command or port. Typos are fine.
                  </Txt>
                </View>
              </View>
              <Txt variant="title3">Try one of these</Txt>
              <View style={{ gap: space.xs }}>
                {STARTERS.map((s) => (
                  <Pressy
                    key={s}
                    onPress={() => send(s)}
                    haptic="light"
                    sink={3}
                    pressScale={0.985}
                    accessibilityLabel={s}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', minHeight: 52, paddingHorizontal: space.md, borderRadius: radius.md + 2, borderWidth: 2, borderBottomWidth: 5, borderColor: colors.border, backgroundColor: colors.surface }}
                  >
                    <Txt variant="headline" style={{ flex: 1 }}>
                      {s}
                    </Txt>
                    <Icon name="arrowRight" size={18} color={colors.accent} />
                  </Pressy>
                ))}
              </View>
              <Txt variant="footnote" tone="secondary" center>
                {aiConfigured() ? 'Pip uses AI, so double-check important facts.' : 'Pip answers from Uplink’s study notes, so it works offline.'}
              </Txt>
            </Animated.View>
          )}
          {messages.map((m, i) => {
            const mine = m.role === 'user';
            const topic = m.topicId ? topicById(m.topicId) : undefined;
            return (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '92%' }}>
                {!mine && <Mascot size={30} bob={false} mood={m.mood ?? 'happy'} />}
                <Animated.View
                  entering={FadeInDown.duration(200)}
                  accessible
                  accessibilityLabel={`${mine ? 'You' : 'Pip'}: ${m.content.replace(/`/g, '')}`}
                  style={{
                    flexShrink: 1,
                    gap: space.xs,
                    backgroundColor: mine ? colors.accent : colors.surface,
                    borderWidth: 2,
                    borderColor: mine ? colors.accent : colors.border,
                    borderRadius: radius.xl,
                    borderBottomRightRadius: mine ? radius.sm : radius.xl,
                    borderBottomLeftRadius: mine ? radius.xl : radius.sm,
                    paddingHorizontal: space.md,
                    paddingVertical: space.sm,
                  }}
                >
                  <Txt variant="body" selectable color={mine ? colors.onAccent : colors.text}>
                    {withCode(m.content, mine ? colors.onAccent : colors.accent)}
                  </Txt>
                  {topic && (
                    <Button
                      size="md"
                      full={false}
                      kind="secondary"
                      icon="book"
                      title={`Open ${topic.title}`}
                      onPress={() => router.push({ pathname: '/topic/[id]', params: { id: topic.id } })}
                    />
                  )}
                  {m.action && (
                    <Button size="md" full={false} kind="secondary" icon="moon" title={m.action.label} onPress={() => router.push(m.action!.route)} />
                  )}
                  {!mine && i === messages.length - 1 && !loading && m.chips?.length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: 2 }}>
                      {m.chips.map((c) => (
                        <Chip key={c} label={c} onPress={() => send(c)} />
                      ))}
                    </View>
                  ) : null}
                </Animated.View>
              </View>
            );
          })}
          {loading && (
            <View accessible accessibilityLabel="Pip is thinking" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
              <Mascot size={30} mood="thinking" />
              <View style={{ backgroundColor: colors.surface, borderRadius: radius.xl, borderBottomLeftRadius: radius.sm, paddingHorizontal: space.md, paddingVertical: space.sm }}>
                <TypingDots />
              </View>
            </View>
          )}
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.xs, paddingHorizontal: GUTTER, paddingVertical: space.xs, borderTopWidth: 1, borderTopColor: colors.border }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => send()}
            submitBehavior="submit"
            placeholder="Ask Pip anything"
            placeholderTextColor={colors.textTertiary}
            maxLength={1500}
            returnKeyType="send"
            accessibilityLabel="Message"
            style={[
              type.body,
              { flex: 1, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, paddingVertical: 11, color: colors.text, minHeight: 44 },
            ]}
          />
          <View style={{ backgroundColor: input.trim() && !loading ? colors.accent : colors.surfaceMuted, borderRadius: 22 }}>
            <IconButton icon="send" label="Send message" color={input.trim() && !loading ? colors.onAccent : colors.textTertiary} onPress={() => send()} haptic="none" />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
