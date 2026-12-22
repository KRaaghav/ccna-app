// The panel that slides in after an answer: result, correct answer, explanation,
// bookmark, AI "Explain this" and "Report" for AI-made questions.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';
import { showAlert } from '../../lib/alert';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSettings } from '../../hooks/useSettings';
import { TOPICS_MAP } from '../../data/blueprint';
import { aiConfigured, aiErrorMessage, explainAnswer } from '../../lib/ai';
import { reportQuestion, toggleBookmark } from '../../lib/db';
import { fillTypo, formatAnswer } from '../../lib/scoring';
import { Question, UserResponse } from '../../lib/types';
import { duration, radius, space, useTheme } from '../../theme';
import { Button, Icon, IconButton, Txt } from '../ui';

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

export function AnswerFeedback({
  question: q,
  response,
  correct,
  xp,
  bookmarked,
  onBookmarkChange,
  onReported,
}: {
  question: Question;
  response: UserResponse | null;
  correct: boolean;
  /** XP just earned for this answer (shown as a small pop). */
  xp?: number;
  bookmarked: boolean;
  onBookmarkChange: (b: boolean) => void;
  onReported?: () => void;
}) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const { settings } = useSettings();
  const [ai, setAi] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const tone = correct ? colors.success : colors.danger;
  const topic = TOPICS_MAP.find((t) => t.section === q.topic && t.title === q.subtopic);
  const [aiFailed, setAiFailed] = useState(false);
  // Pip can answer offline from the study notes, so this always works.
  const askPip = () => router.push({ pathname: '/tutor', params: { q: `${q.subtopic}: ${q.question}` } });

  const explain = async () => {
    setAiLoading(true);
    try {
      setAi(
        await explainAnswer({
          question: q.question,
          options: q.options,
          userAnswer: describeResponse(q, response),
          correctAnswer: formatAnswer(q),
          explanation: q.explanation,
          eli15: settings.eli15,
        }),
      );
    } catch (e) {
      setAi(aiErrorMessage(e));
      setAiFailed(true);
    } finally {
      setAiLoading(false);
    }
  };

  const report = () =>
    showAlert('Report this AI question?', 'It will be hidden and won’t appear in quizzes again.', [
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
    <Animated.View
      entering={FadeInDown.duration(duration.base)}
      accessibilityLiveRegion="polite"
      style={{ backgroundColor: correct ? colors.successSoft : colors.dangerSoft, borderRadius: radius.lg, padding: space.md, gap: space.sm }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
        <Icon name={correct ? 'checkCircle' : 'xCircle'} solid size={28} color={tone} />
        <Txt variant="title3" color={tone} style={{ flex: 1 }} accessibilityRole="header">
          {correct ? 'Correct!' : 'Not quite'}
        </Txt>
        {xp ? (
          <Animated.View entering={ZoomIn.delay(120).springify()} style={{ backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: space.xs, paddingVertical: 3 }}>
            <Txt variant="footnote" weight="700" tone="accent" accessibilityLabel={`${xp} XP earned`}>
              +{xp} XP
            </Txt>
          </Animated.View>
        ) : null}
        <IconButton
          icon="bookmark"
          solid={bookmarked}
          color={colors.accent}
          label={bookmarked ? 'Remove bookmark' : 'Bookmark this question'}
          onPress={async () => onBookmarkChange(await toggleBookmark(db, q.id))}
        />
      </View>
      {correct && fillTypo(q, response) && (
        <Txt variant="footnote" tone="secondary">
          Tiny typo, still counted! It’s spelled <Txt variant="footnote" weight="700">{fillTypo(q, response)}</Txt>.
        </Txt>
      )}
      {!correct && (
        <View style={{ gap: 2 }}>
          <Txt variant="footnote" tone="secondary" weight="600">
            CORRECT ANSWER
          </Txt>
          <Txt variant="headline">{formatAnswer(q)}</Txt>
        </View>
      )}
      <Txt variant="callout">{q.explanation}</Txt>
      {ai && (
        <Animated.View entering={FadeInDown} style={{ backgroundColor: colors.surface, borderRadius: radius.md, padding: space.sm, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="sparkles" size={16} solid color={colors.ai} />
            <Txt variant="footnote" tone="ai" weight="700">
              AI tutor
            </Txt>
          </View>
          <Txt variant="callout">{ai}</Txt>
        </Animated.View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        {topic && (
          <Button
            size="md"
            full={false}
            kind="secondary"
            icon="book"
            title="Review key points"
            accessibilityHint={`Opens the ${topic.title} notes`}
            onPress={() => router.push({ pathname: '/topic/[id]', params: { id: topic.id } })}
          />
        )}
        {aiConfigured() && !ai && (
          <Button size="md" full={false} kind="secondary" icon="sparkles" title={correct ? 'Explain more' : 'Explain this'} loading={aiLoading} onPress={explain} />
        )}
        {(!aiConfigured() || aiFailed) && (
          <Button size="md" full={false} kind="secondary" icon="chat" title="Ask Pip" accessibilityHint="Opens Pip with this question" onPress={askPip} />
        )}
        {q.source === 'ai' && <Button size="md" full={false} kind="tertiary" icon="flag" title="Report" onPress={report} />}
      </View>
    </Animated.View>
  );
}
