import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { Alert, Pressable, View } from 'react-native';
import flashcards from '../../data/flashcards.json';
import { Button, Card, FadeIn, PressableCard, ProgressBar, Row, Screen, SectionTitle, StatTile, Txt } from '../../components/legacy';
import { useFocusLoad } from '../../hooks/useLoad';
import { useSettings } from '../../hooks/useSettings';
import { useTheme } from '../../hooks/useTheme';
import { BADGES } from '../../lib/badges';
import { checkNewBadges, getCardStates, getMastery, getSummary } from '../../lib/db';
import { weakestTopics } from '../../lib/quizBuilder';
import { levelInfo } from '../../lib/scoring';
import { isDue } from '../../lib/srs';
import { daysBetween, dayKey } from '../../lib/streak';
import { TOPICS } from '../../lib/types';
import { radius, space } from '../../lib/theme';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { settings } = useSettings();

  const { data } = useFocusLoad(async () => {
    const [summary, states, mastery, fresh] = await Promise.all([
      getSummary(db),
      getCardStates(db),
      getMastery(db),
      checkNewBadges(db),
    ]);
    if (fresh.length) {
      const names = fresh.map((id) => BADGES.find((b) => b.id === id)).filter(Boolean).map((b) => `${b!.icon} ${b!.title}`);
      Alert.alert(fresh.length === 1 ? 'New badge unlocked!' : 'New badges unlocked!', names.join('\n'));
    }
    const dueCards = flashcards.filter((c) => isDue(states.get(c.id))).length;
    return { summary, dueCards, weakest: weakestTopics(mastery, 1)[0] };
  });

  if (!settings.onboarded) return <Redirect href="/onboarding" />;

  const s = data?.summary;
  const lvl = levelInfo(s?.xp ?? 0);
  const todayQs = s?.today?.questions ?? 0;
  const dailyDone = !!s?.today?.daily_done;
  const daysLeft = settings.examDate ? daysBetween(dayKey(), settings.examDate) : null;

  // "Continue studying" picks the most useful next thing.
  const continueAction = (): { label: string; go: () => void } => {
    if (!dailyDone) return { label: 'Daily challenge', go: () => router.push({ pathname: '/quiz', params: { mode: 'daily' } }) };
    if ((data?.dueCards ?? 0) >= 10) return { label: `${data!.dueCards} flashcards due`, go: () => router.push('/flashcards') };
    return { label: 'Weak-spot quiz', go: () => router.push({ pathname: '/quiz', params: { mode: 'weak' } }) };
  };
  const next = continueAction();

  return (
    <Screen>
      <Row>
        <View style={{ flex: 1 }}>
          <Txt variant="caption" muted>
            {greeting()}
          </Txt>
          <Txt variant="title" accessibilityRole="header">
            Ready to study?
          </Txt>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Settings" hitSlop={10} onPress={() => router.push('/settings')}>
          <Ionicons name="settings-outline" size={26} color={colors.text} />
        </Pressable>
      </Row>

      <FadeIn>
        <Card style={{ backgroundColor: colors.accent, borderColor: colors.accent, gap: space.md }}>
          <Row>
            <Txt color={colors.onAccent} variant="label" style={{ flex: 1 }}>
              Today’s goal
            </Txt>
            <Txt color={colors.onAccent} variant="label">
              {Math.min(todayQs, settings.dailyGoal)}/{settings.dailyGoal} questions
            </Txt>
          </Row>
          <View style={{ height: 10, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}>
            <View
              style={{
                height: 10,
                width: `${Math.min(100, (todayQs / settings.dailyGoal) * 100)}%`,
                backgroundColor: colors.onAccent,
                borderRadius: 10,
              }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Continue studying: ${next.label}`}
            onPress={next.go}
            style={({ pressed }) => ({
              backgroundColor: colors.onAccent,
              borderRadius: radius.pill,
              paddingVertical: 14,
              alignItems: 'center',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Txt variant="label" color={colors.accent}>
              Continue studying → {next.label}
            </Txt>
          </Pressable>
        </Card>
      </FadeIn>

      <Row>
        <StatTile label="Streak" value={`${s?.streak ?? 0} day${s?.streak === 1 ? '' : 's'}`} icon="🔥" />
        <StatTile label="Freezes" value={s?.freezes ?? 0} icon="🧊" />
        <StatTile label="Level" value={lvl.level} icon="⭐" />
      </Row>
      <Card>
        <Row>
          <Txt variant="label" style={{ flex: 1 }}>
            Level {lvl.level}
          </Txt>
          <Txt variant="caption" muted>
            {lvl.into}/{lvl.needed} XP
          </Txt>
        </Row>
        <ProgressBar value={lvl.into / lvl.needed} />
        <Txt variant="caption" muted>
          {s?.xp ?? 0} XP total
        </Txt>
      </Card>

      <PressableCard onPress={() => router.push(settings.examDate ? '/plan' : '/settings')} accessibilityLabel="Exam countdown">
        <Row>
          <Txt style={{ fontSize: 30 }}>📅</Txt>
          <View style={{ flex: 1 }}>
            {daysLeft === null ? (
              <>
                <Txt variant="label">Set your exam date</Txt>
                <Txt variant="caption" muted>
                  Get a countdown and a personal study plan
                </Txt>
              </>
            ) : daysLeft >= 0 ? (
              <>
                <Txt variant="heading">{daysLeft === 0 ? 'Exam day — you got this!' : `${daysLeft} days to your exam`}</Txt>
                <Txt variant="caption" muted>
                  Tap for your study plan
                </Txt>
              </>
            ) : (
              <>
                <Txt variant="label">Exam date has passed</Txt>
                <Txt variant="caption" muted>
                  Update it in Settings
                </Txt>
              </>
            )}
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </Row>
      </PressableCard>

      <SectionTitle>Daily challenge</SectionTitle>
      <Card>
        <Row>
          <Txt style={{ fontSize: 28 }}>{dailyDone ? '✅' : '🎯'}</Txt>
          <View style={{ flex: 1 }}>
            <Txt variant="label">{dailyDone ? 'Done for today!' : '5 questions + 1 subnet problem'}</Txt>
            <Txt variant="caption" muted>
              {dailyDone ? 'Come back tomorrow for a new one' : '+50 XP bonus'}
            </Txt>
          </View>
          {!dailyDone && <Button small title="Start" onPress={() => router.push({ pathname: '/quiz', params: { mode: 'daily' } })} />}
        </Row>
      </Card>

      <SectionTitle>Study tools</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {[
          { icon: '🗺️', title: 'Study plan', go: () => router.push('/plan') },
          { icon: '⏱️', title: 'Focus timer', go: () => router.push('/pomodoro') },
          { icon: '✨', title: 'Ask the tutor', go: () => router.push('/tutor') },
          { icon: '🏅', title: 'Badges', go: () => router.push('/badges') },
        ].map((t) => (
          <PressableCard key={t.title} onPress={t.go} accessibilityLabel={t.title} style={{ flexBasis: '47%', flexGrow: 1, alignItems: 'flex-start' }}>
            <Txt style={{ fontSize: 26 }}>{t.icon}</Txt>
            <Txt variant="label">{t.title}</Txt>
          </PressableCard>
        ))}
      </View>

      {data?.weakest && s && s.questionsAnswered > 0 && (
        <Card alt>
          <Txt variant="caption" muted>
            💡 Tip
          </Txt>
          <Txt>
            Your weakest area is <Txt variant="label">{TOPICS[data.weakest].name}</Txt>. A weak-spot quiz will focus there.
          </Txt>
        </Card>
      )}
    </Screen>
  );
}
