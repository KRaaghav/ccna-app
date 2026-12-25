// Details after an answer (the result itself is in the quiz footer): correct answer,
// explanation, bookmark, AI "Explain this" and "Report" for AI-made questions.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';
import { showAlert } from '../../lib/alert';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSettings } from '../../hooks/useSettings';
import { TOPICS_MAP } from '../../data/blueprint';
import { aiConfigured, aiErrorMessage, explainAnswer } from '../../lib/ai';
import { reportQuestion, toggleBookmark } from '../../lib/db';
import { openReport } from '../../lib/report';
import { fillTypo, formatAnswer } from '../../lib/scoring';
import { Question, UserResponse } from '../../lib/types';
import { duration, radius, space, useTheme } from '../../theme';
import { Button, Icon, IconButton, Txt } from '../ui';
import { WrongHelp } from './WrongHelp';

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
      style={{ backgroundColor: colors.surface, borderWidth: 2, borderColor: correct ? colors.success : colors.danger, borderRadius: radius.lg, padding: space.md, gap: space.sm }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
        <Txt variant="headline" style={{ flex: 1 }} accessibilityRole="header">
          {correct ? 'Why it’s right' : q.type === 'order' ? 'The right order' : q.type === 'match' ? 'How they pair up' : `Answer: ${formatAnswer(q)}`}
        </Txt>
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
          Small typo, still counted. It’s spelled <Txt variant="footnote" weight="700">{fillTypo(q, response)}</Txt>.
        </Txt>
      )}
      {!correct && (q.type === 'order' || q.type === 'match') && <Txt variant="callout" weight="700">{formatAnswer(q)}</Txt>}
      <Txt variant="callout">{q.explanation}</Txt>
      {!correct && <WrongHelp question={q} response={response} />}
      {ai && (
        <Animated.View entering={FadeInDown} style={{ backgroundColor: colors.aiSoft, borderRadius: radius.md, padding: space.sm, gap: 4 }}>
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
        {q.source !== 'ai' && (
          <Button size="md" full={false} kind="tertiary" icon="flag" title="Report a mistake" accessibilityHint="Opens a form on GitHub with this question filled in" onPress={() => openReport(q)} />
        )}
        {q.source === 'ai' && <Button size="md" full={false} kind="tertiary" icon="flag" title="Report and hide" onPress={report} />}
      </View>
    </Animated.View>
  );
}
