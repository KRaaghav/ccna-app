// Generate new AI-made questions for a topic (weakest topic preselected).

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Card, Chip, Button, Row, Screen, Txt } from '../components/legacy';
import { useTheme } from '../hooks/useTheme';
import { aiConfigured, aiErrorMessage, AI_MESSAGES, generateQuestions } from '../lib/ai';
import { getMastery, upsertQuestions } from '../lib/db';
import { weakestTopics } from '../lib/quizBuilder';
import { Topic, TOPIC_IDS, TOPICS } from '../lib/types';

export default function AiPractice() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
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
        setError("The AI didn't return any usable questions. Try again.");
        return;
      }
      await upsertQuestions(db, qs);
      router.replace({ pathname: '/quiz', params: { mode: 'topic', ids: qs.map((q) => q.id).join(',') } });
    } catch (e) {
      setError(aiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen edges={[]}>
      <Card>
        <Txt variant="heading">Fresh questions, made for you ✨</Txt>
        <Txt muted>
          The AI writes 5 new multiple-choice questions on the topic you pick. They’re saved to your question bank with an
          “AI-made” label.
        </Txt>
        <Txt variant="caption" color={colors.warning}>
          AI can be wrong. If a question looks off, tap “Report wrong question” after answering and it’ll be hidden.
        </Txt>
      </Card>
      <Txt variant="label">Topic</Txt>
      <Row style={{ flexWrap: 'wrap' }}>
        {TOPIC_IDS.map((t) => (
          <Chip key={t} label={`${TOPICS[t].short}${weak.includes(t) ? ' • weak' : ''}`} selected={topic === t} onPress={() => setTopic(t)} />
        ))}
      </Row>
      {error && (
        <Txt color={colors.warning} accessibilityLiveRegion="polite">
          {error}
        </Txt>
      )}
      <Button title={loading ? 'Writing questions…' : 'Generate 5 questions'} loading={loading} onPress={generate} disabled={!aiConfigured()} />
      <Txt variant="caption" muted center>
        Uses 1 of your ~20 daily AI requests.
      </Txt>
    </Screen>
  );
}
