// "Ask the tutor" chat. Messages live only in memory for this visit.

import * as Linking from 'expo-linking';
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, ScrollViewInstance, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mascot, MascotSays } from '../components/Mascot';
import { Button, Chip, Icon, IconButton, Skeleton, Toggle, Txt } from '../components/ui';
import { useHaptics } from '../hooks/useHaptics';
import { useSettings } from '../hooks/useSettings';
import { aiConfigured, aiErrorMessage, askTutor, ChatMessage, claudeLink, tutorPrompt } from '../lib/ai';
import { GUTTER, radius, space, type, useTheme } from '../theme';

const STARTERS = [
  'Router vs switch: what’s the difference?',
  'How is the OSPF DR elected?',
  'Standard vs extended ACLs?',
  'How does PAT track connections?',
];

export default function Tutor() {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const { settings, update } = useSettings();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuestion, setLastQuestion] = useState('');
  const openInClaude = (q: string) => Linking.openURL(claudeLink(tutorPrompt(q, settings.eli15)));
  const scroll = useRef<ScrollViewInstance>(null);

  const send = async (text = input) => {
    const content = text.trim();
    if (!content || loading) return;
    haptics.tap();
    const next: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setLastQuestion(content);
    // No backend yet: hand the question to Claude with it already typed in.
    if (!aiConfigured()) {
      setMessages([...next, { role: 'assistant', content: 'I opened Claude for you with your question already typed in. Come back here anytime!' }]);
      openInClaude(content);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const reply = await askTutor(next, settings.eli15);
      setMessages([...next, { role: 'assistant', content: reply }]);
    } catch (e) {
      haptics.error();
      setError(aiErrorMessage(e));
      setMessages(messages); // drop the unanswered question so it can be retried
      setInput(content);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER, minHeight: 52, gap: space.xs }}>
          <Icon name="sparkles" size={20} color={colors.ai} />
          <Txt variant="subhead" style={{ flex: 1 }}>
            Explain like I’m 15
          </Txt>
          <Toggle label="Explain like I’m 15" value={settings.eli15} onValueChange={(v) => update({ eli15: v })} />
        </View>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ padding: GUTTER, gap: space.sm }}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {messages.length === 0 && (
            <Animated.View entering={FadeInDown} style={{ gap: space.md, paddingTop: space.lg }}>
              <MascotSays
                size={64}
                text="Hi, I’m Pip! Ask me anything about the CCNA, like a confusing topic, a command, or a question you missed. I’ll keep it simple."
              />
              <Txt variant="footnote" tone="secondary" center>
                {aiConfigured()
                  ? 'Pip sticks to networking and says when it isn’t sure. AI can make mistakes, so double-check important facts.'
                  : 'Pip will open your question in Claude (free account needed) until the Uplink AI server is set up.'}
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
            return (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '92%' }}>
              {!mine && <Mascot size={30} bob={false} mood="happy" />}
              <Animated.View
                entering={FadeInDown.duration(200)}
                accessible
                accessibilityLabel={`${mine ? 'You' : 'Tutor'}: ${m.content}`}
                style={{
                  flexShrink: 1,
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
          {error && (
            <Animated.View entering={FadeInDown} style={{ backgroundColor: colors.warningSoft, borderRadius: radius.md, padding: space.sm, flexDirection: 'row', gap: space.xs }} accessibilityLiveRegion="polite">
              <Icon name="info" size={20} color={colors.warning} />
              <View style={{ flex: 1, gap: space.xs }}>
                <Txt variant="footnote">{error}</Txt>
                {lastQuestion ? <Button size="md" full={false} kind="secondary" icon="sparkles" title="Ask Claude instead" onPress={() => openInClaude(lastQuestion)} /> : null}
              </View>
            </Animated.View>
          )}
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.xs, paddingHorizontal: GUTTER, paddingVertical: space.xs, borderTopWidth: 1, borderTopColor: colors.border }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask Pip a CCNA question…"
            placeholderTextColor={colors.textTertiary}
            multiline
            maxLength={1500}
            accessibilityLabel="Message"
            style={[
              type.body,
              { flex: 1, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, paddingTop: 11, paddingBottom: 11, color: colors.text, maxHeight: 120, minHeight: 44 },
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
