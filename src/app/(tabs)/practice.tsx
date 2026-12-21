import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { Alert, View } from 'react-native';
import { Chip, PressableCard, ProgressBar, Row, Screen, SectionTitle, Txt } from '../../components/legacy';
import { useFocusLoad } from '../../hooks/useLoad';
import { useTheme } from '../../hooks/useTheme';
import { getBookmarkIds, getMastery, getMistakeIds, questionCounts } from '../../lib/db';
import { QuizMode, Topic, TOPIC_IDS, TOPICS } from '../../lib/types';
import { topicColors } from '../../lib/theme';

const start = (mode: QuizMode, extra: Record<string, string> = {}) =>
  router.push({ pathname: '/quiz', params: { mode, ...extra } });

function ModeCard({
  icon,
  title,
  body,
  onPress,
  color,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  body: string;
  onPress: () => void;
  color?: string;
}) {
  const { colors } = useTheme();
  return (
    <PressableCard onPress={onPress} accessibilityLabel={`${title}. ${body}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          backgroundColor: colors.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={22} color={color ?? colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="label">{title}</Txt>
        <Txt variant="caption" muted>
          {body}
        </Txt>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </PressableCard>
  );
}

export default function Practice() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [mixedCount, setMixedCount] = React.useState(10);
  const { data } = useFocusLoad(async () => ({
    counts: await questionCounts(db),
    mastery: await getMastery(db),
    mistakes: (await getMistakeIds(db)).length,
    bookmarks: (await getBookmarkIds(db)).length,
  }));

  const total = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : 0;

  return (
    <Screen>
      <Txt variant="title" accessibilityRole="header">
        Practice
      </Txt>
      <Txt muted>{total} questions in your bank</Txt>

      <SectionTitle>Quizzes</SectionTitle>
      <PressableCard onPress={() => start('mixed', { count: String(mixedCount) })} accessibilityLabel={`Mixed quiz, ${mixedCount} questions`}>
        <Row>
          <Ionicons name="shuffle" size={22} color={colors.accent} />
          <Txt variant="label" style={{ flex: 1 }}>
            Mixed quiz
          </Txt>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </Row>
        <Txt variant="caption" muted>
          Questions from every topic, weighted like the real exam
        </Txt>
        <Row>
          {[10, 25, 50].map((n) => (
            <Chip key={n} label={`${n}`} selected={mixedCount === n} onPress={() => setMixedCount(n)} />
          ))}
        </Row>
      </PressableCard>
      <ModeCard
        icon="timer"
        title="Full exam"
        body="100 questions • 120 minutes • no hints until the end"
        onPress={() =>
          Alert.alert('Start a full exam?', 'You have 120 minutes for 100 questions. Like the real exam, you can’t go back to earlier questions.', [
            { text: 'Not now', style: 'cancel' },
            { text: 'Start', onPress: () => start('exam') },
          ])
        }
      />
      <ModeCard icon="flash" title="Weak-spot mode" body="Built from your lowest topics and most-missed questions" onPress={() => start('weak')} />
      <ModeCard
        icon="refresh"
        title="Review mistakes"
        body={data?.mistakes ? `${data.mistakes} question${data.mistakes === 1 ? '' : 's'} to fix` : 'Nothing to review yet'}
        onPress={() => start('mistakes', { count: '25' })}
      />
      <ModeCard
        icon="bookmark"
        title="Bookmarked only"
        body={data?.bookmarks ? `${data.bookmarks} saved` : 'Bookmark questions to see them here'}
        onPress={() => start('bookmarks')}
      />
      <ModeCard icon="sparkles" color={colors.ai} title="AI practice" body="Fresh AI-made questions for your weak topics" onPress={() => router.push('/ai-practice')} />

      <SectionTitle>By topic</SectionTitle>
      {TOPIC_IDS.map((t: Topic) => (
        <PressableCard
          key={t}
          onPress={() => start('topic', { topic: String(t), count: '10' })}
          accessibilityLabel={`${TOPICS[t].name}, ${Math.round((data?.mastery[t] ?? 0) * 100)} percent mastery`}
        >
          <Row>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: topicColors[t - 1] }} />
            <Txt variant="label" style={{ flex: 1 }}>
              {t}. {TOPICS[t].name}
            </Txt>
            <Txt variant="caption" muted>
              {Math.round(TOPICS[t].weight * 100)}% of exam
            </Txt>
          </Row>
          <ProgressBar value={data?.mastery[t] ?? 0} color={topicColors[t - 1]} height={6} />
          <Txt variant="caption" muted>
            {data?.counts[t] ?? 0} questions • {Math.round((data?.mastery[t] ?? 0) * 100)}% mastery
          </Txt>
        </PressableCard>
      ))}
    </Screen>
  );
}
