// "Ask Pip" chat. Pip answers right here: with the AI server when it's set up,
// and from Uplink's own study material otherwise (offline, no account needed).
// Messages live only in memory for this visit.

import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, ScrollViewInstance, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mascot, MascotSays } from '../components/Mascot';
import { Button, Chip, IconButton, Skeleton, Toggle, Txt } from '../components/ui';
import { topicById } from '../data/blueprint';
import { useHaptics } from '../hooks/useHaptics';
import { useSettings } from '../hooks/useSettings';
import { aiConfigured, askTutor } from '../lib/ai';
import { pipAnswer } from '../lib/pip';
import { GUTTER, radius, space, type, useTheme } from '../theme';

const STARTERS = ['What is a VLAN?', 'How is the OSPF DR elected?', 'What port does SSH use?', 'Standard vs extended ACLs?'];

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  /** Study topic Pip suggests opening. */
  topicId?: string;
}

export default function Tutor() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const { settings, update } = useSettings();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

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
        const r = pipAnswer(content);
        reply = { role: 'assistant', content: `(The AI is resting right now, so here’s my offline answer.)\n\n${r.text}`, topicId: r.topicId };
      }
    } else {
      // A tiny pause so Pip feels like it's thinking rather than instant.
      await new Promise((r) => setTimeout(r, 450));
      const r = pipAnswer(content);
      reply = { role: 'assistant', content: r.text, topicId: r.topicId };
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
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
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
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {messages.length === 0 && (
            <Animated.View entering={FadeInDown} style={{ gap: space.md, paddingTop: space.md }}>
              <MascotSays size={64} text="Hi, I’m Pip! Ask me anything about the CCNA, like a topic, a command or a port. I’ll keep it short and simple." />
              <Txt variant="footnote" tone="secondary" center>
                {aiConfigured() ? 'Pip uses AI, so double-check important facts.' : 'Pip answers from Uplink’s study notes, so it works offline.'}
              </Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, justifyContent: 'center' }}>
                {STARTERS.map((s) => (
                  <Chip key={s} label={s} onPress={() => send(s)} />
                ))}
              </View>
            </Animated.View>
          )}
          {messages.map((m, i) => {
            const mine = m.role === 'user';
            const topic = m.topicId ? topicById(m.topicId) : undefined;
            return (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '92%' }}>
                {!mine && <Mascot size={30} bob={false} />}
                <Animated.View
                  entering={FadeInDown.duration(200)}
                  accessible
                  accessibilityLabel={`${mine ? 'You' : 'Pip'}: ${m.content}`}
                  style={{
                    flexShrink: 1,
                    gap: space.xs,
                    backgroundColor: mine ? colors.accent : colors.surface,
                    borderRadius: radius.xl,
                    borderBottomRightRadius: mine ? radius.sm : radius.xl,
                    borderBottomLeftRadius: mine ? radius.xl : radius.sm,
                    paddingHorizontal: space.md,
                    paddingVertical: space.sm,
                  }}
                >
                  <Txt variant="body" selectable color={mine ? colors.onAccent : colors.text}>
                    {m.content}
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
                </Animated.View>
              </View>
            );
          })}
          {loading && (
            <View accessible accessibilityLabel="Pip is thinking" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
              <Mascot size={30} mood="thinking" />
              <View style={{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.sm, gap: 6, width: 140 }}>
                <Skeleton width="90%" height={10} />
                <Skeleton width="60%" height={10} />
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
            placeholder="Ask Pip a CCNA question…"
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
