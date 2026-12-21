// Shown after answering: right/wrong, the correct answer, explanation,
// bookmark, AI "Explain this", and "Report" for AI-made questions.

import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useSettings } from '../hooks/useSettings';
import { useTheme } from '../hooks/useTheme';
import { aiErrorMessage, explainAnswer } from '../lib/ai';
import { reportQuestion, toggleBookmark } from '../lib/db';
import { formatAnswer } from '../lib/scoring';
import { Question, UserResponse } from '../lib/types';
import { radius, space } from '../lib/theme';
import { Button, Card, FadeIn, Row, Txt } from './legacy';

export function describeResponse(q: Question, r: UserResponse | null): string {
  if (r === null || r === undefined) return '(no answer)';
  switch (q.type) {
    case 'single':
      return q.options[r as number] ?? '(no answer)';
    case 'multi':
      return (r as number[]).map((i) => q.options[i]).join(' • ') || '(no answer)';
    case 'order':
      return (r as number[]).map((i, n) => `${n + 1}. ${q.options[i]}`).join('\n');
    case 'match':
      return q.options.map((o, i) => `${o} → ${q.matchTargets?.[(r as number[])[i]] ?? '?'}`).join('\n');
    case 'fill':
      return String((r as string[])[0] ?? '');
  }
}

export function Feedback({
  question: q,
  response,
  correct,
  bookmarked,
  onBookmarkChange,
  onReported,
}: {
  question: Question;
  response: UserResponse | null;
  correct: boolean;
  bookmarked: boolean;
  onBookmarkChange: (b: boolean) => void;
  onReported?: () => void;
}) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const { settings } = useSettings();
  const [ai, setAi] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const explain = async () => {
    setAiLoading(true);
    try {
      const text = await explainAnswer({
        question: q.question,
        options: q.options,
        userAnswer: describeResponse(q, response),
        correctAnswer: formatAnswer(q),
        explanation: q.explanation,
        eli15: settings.eli15,
      });
      setAi(text);
    } catch (e) {
      setAi(`⚠️ ${aiErrorMessage(e)}`);
    } finally {
      setAiLoading(false);
    }
  };

  const report = () =>
    Alert.alert('Report this AI question?', "It will be hidden and won't appear in quizzes again.", [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Report',
        style: 'destructive',
        onPress: async () => {
          await reportQuestion(db, q.id);
          onReported?.();
        },
      },
    ]);

  return (
    <FadeIn>
      <Card
        style={{ borderColor: correct ? colors.success : colors.danger, borderWidth: 2 }}
        accessibilityLiveRegion="polite"
      >
        <Row>
          <Ionicons
            name={correct ? 'checkmark-circle' : 'close-circle'}
            size={28}
            color={correct ? colors.success : colors.danger}
          />
          <Txt variant="heading" color={correct ? colors.success : colors.danger} style={{ flex: 1 }}>
            {correct ? 'Correct!' : 'Not quite'}
          </Txt>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={bookmarked ? 'Remove bookmark' : 'Bookmark question'}
            hitSlop={10}
            onPress={async () => onBookmarkChange(await toggleBookmark(db, q.id))}
          >
            <Ionicons name={bookmarked ? 'bookmark' : 'bookmark-outline'} size={26} color={colors.accent} />
          </Pressable>
        </Row>
        {!correct && (
          <View style={{ gap: 2 }}>
            <Txt variant="caption" muted>
              Correct answer
            </Txt>
            <Txt variant="label">{formatAnswer(q)}</Txt>
          </View>
        )}
        <Txt>{q.explanation}</Txt>
        {ai && (
          <View style={{ backgroundColor: colors.cardAlt, borderRadius: radius.md, padding: space.md, gap: 4 }}>
            <Txt variant="caption" color={colors.ai} style={{ fontWeight: '700' }}>
              ✨ AI tutor
            </Txt>
            <Txt>{ai}</Txt>
          </View>
        )}
        <Row style={{ flexWrap: 'wrap' }}>
          {!ai && (
            <Button
              small
              kind="secondary"
              title={correct ? 'Explain more' : 'Explain this'}
              icon="✨"
              loading={aiLoading}
              onPress={explain}
            />
          )}
          {q.source === 'ai' && <Button small kind="ghost" title="Report wrong question" onPress={report} />}
        </Row>
      </Card>
    </FadeIn>
  );
}
