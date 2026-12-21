// "Ask the tutor" chat. Messages live only in memory for this visit.

import React, { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, ScrollViewInstance, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Chip, Row, Txt } from '../components/legacy';
import { useSettings } from '../hooks/useSettings';
import { useTheme } from '../hooks/useTheme';
import { aiConfigured, aiErrorMessage, AI_MESSAGES, askTutor, ChatMessage } from '../lib/ai';
import { radius, space } from '../lib/theme';

const STARTERS = [
  'What is the difference between a router and a switch?',
  'Explain OSPF DR/BDR election',
  'When do I use a standard vs extended ACL?',
  'How does PAT keep track of connections?',
];

export default function Tutor() {
  const { colors } = useTheme();
  const { settings, update } = useSettings();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(aiConfigured() ? null : AI_MESSAGES.config);
  const scroll = useRef<ScrollViewInstance>(null);

  const send = async (text = input) => {
    const content = text.trim();
    if (!content || loading) return;
    const next: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setLoading(true);
    setError(null);
    try {
      const reply = await askTutor(next, settings.eli15);
      setMessages([...next, { role: 'assistant', content: reply }]);
    } catch (e) {
      setError(aiErrorMessage(e));
      setMessages(messages); // drop the unanswered question so it can be retried
      setInput(content);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <Row style={{ paddingHorizontal: space.lg, paddingVertical: space.sm }}>
          <Txt variant="caption" style={{ flex: 1 }}>
            Explain like I’m 15
          </Txt>
          <Switch
            value={settings.eli15}
            onValueChange={(v) => update({ eli15: v })}
            trackColor={{ true: colors.accent }}
            accessibilityLabel="Explain like I'm 15"
          />
        </Row>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ padding: space.lg, gap: space.md }}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
        >
          {messages.length === 0 && (
            <View style={{ gap: space.md }}>
              <Txt variant="heading">Ask anything about the CCNA ✨</Txt>
              <Txt muted variant="caption">
                The tutor sticks to networking topics and will tell you when it isn’t sure. AI can make mistakes — double-check
                important facts. About 20 AI requests per day.
              </Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {STARTERS.map((s) => (
                  <Chip key={s} label={s} onPress={() => send(s)} />
                ))}
              </View>
            </View>
          )}
          {messages.map((m, i) => (
            <View
              key={i}
              accessible
              accessibilityLabel={`${m.role === 'user' ? 'You' : 'Tutor'}: ${m.content}`}
              style={{
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '88%',
                backgroundColor: m.role === 'user' ? colors.accent : colors.card,
                borderRadius: radius.lg,
                borderWidth: m.role === 'user' ? 0 : 1,
                borderColor: colors.border,
                padding: space.md,
              }}
            >
              <Txt selectable color={m.role === 'user' ? colors.onAccent : colors.text}>
                {m.content}
              </Txt>
            </View>
          ))}
          {loading && <ActivityIndicator color={colors.accent} style={{ alignSelf: 'flex-start' }} />}
          {error && (
            <Txt color={colors.warning} variant="caption" accessibilityLiveRegion="polite">
              {error}
            </Txt>
          )}
        </ScrollView>
        <Row style={{ padding: space.md, borderTopWidth: 1, borderTopColor: colors.border }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask a CCNA question…"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={1500}
            accessibilityLabel="Message"
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: space.md,
              paddingVertical: 10,
              fontSize: 16,
              color: colors.text,
              maxHeight: 120,
            }}
          />
          <Button small title="Send" onPress={() => send()} disabled={!input.trim() || loading} />
        </Row>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
