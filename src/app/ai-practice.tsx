// Generate new AI-made questions for a section (weakest section preselected).

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button, Card, Chip, Icon, Screen, SectionHeader, Txt } from '../components/ui';
import { useHaptics } from '../hooks/useHaptics';
import { aiConfigured, aiErrorMessage, AI_MESSAGES, generateQuestions } from '../lib/ai';
import { getMastery, upsertQuestions } from '../lib/db';
import { weakestTopics } from '../lib/quizBuilder';
import { Topic, TOPIC_IDS, TOPICS } from '../lib/types';
import { radius, space, useTheme } from '../theme';

export default function AiPractice() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [topic, setTopic] = useState<Topic>(3);
  const [weak, setWeak] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(aiConfigured() ? null : AI_MESSAGES.config);

  useEffect(() => {
    getMastery(db).then((m) => {
      const w = weakestTopics(m, 2);
      setWeak(w);
      setTopic(w[0]);
    });
  }, [db]);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = await generateQuestions(topic, 5);
      if (!qs.length) {
        setError('The AI didn’t return any usable questions. Try again.');
        return;
      }
      await upsertQuestions(db, qs);
      haptics.success();
      router.replace({ pathname: '/quiz', params: { mode: 'topic', ids: qs.map((q) => q.id).join(',') } });
    } catch (e) {
      haptics.error();
      setError(aiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen footer={<Button title={loading ? 'Writing questions…' : 'Generate 5 questions'} icon="sparkles" loading={loading} onPress={generate} disabled={!aiConfigured()} />}>
      <Card style={{ gap: space.sm, backgroundColor: colors.aiSoft, borderColor: colors.aiSoft }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Icon name="sparkles" solid color={colors.ai} />
          <Txt variant="headline">Fresh questions, made for you</Txt>
        </View>
        <Txt variant="callout">
          The AI writes 5 new multiple-choice questions for the section you pick. They’re saved to your bank with an “AI-made” label.
        </Txt>
        <Txt variant="footnote" tone="secondary">
          AI can be wrong. If a question looks off, tap Report after answering and it’ll be hidden.
        </Txt>
      </Card>
      <SectionHeader title="Section" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        {TOPIC_IDS.map((t) => (
          <Chip key={t} label={`${TOPICS[t].short}${weak.includes(t) ? ' · weak' : ''}`} icon={weak.includes(t) ? 'bolt' : undefined} selected={topic === t} onPress={() => setTopic(t)} />
        ))}
      </View>
      {error && (
        <Animated.View entering={FadeInDown} style={{ backgroundColor: colors.warningSoft, borderRadius: radius.md, padding: space.sm, flexDirection: 'row', gap: space.xs }} accessibilityLiveRegion="polite">
          <Icon name="info" size={20} color={colors.warning} />
          <Txt variant="footnote" style={{ flex: 1 }}>
            {error}
          </Txt>
        </Animated.View>
      )}
      <Txt variant="footnote" tone="secondary" center>
        Uses 1 of your ~20 daily AI requests.
      </Txt>
    </Screen>
  );
}
