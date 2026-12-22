// Home: streak, today's goal, one "Study next" recommendation, countdown, XP.

import { Redirect, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { showAlert } from '../../lib/alert';
import Animated from 'react-native-reanimated';
import {
  Button,
  Card,
  CardButton,
  Icon,
  IconButton,
  IconName,
  ListGroup,
  ListRow,
  ProgressBar,
  ProgressRing,
  Screen,
  SectionHeader,
  SkeletonScreen,
  Txt,
} from '../../components/ui';
import { TOPICS_MAP } from '../../data/blueprint';
import flashcards from '../../data/flashcards.json';
import { useFocusLoad } from '../../hooks/useLoad';
import { useSettings } from '../../hooks/useSettings';
import { BADGES } from '../../lib/badges';
import { DailyChallenges } from '../../components/DailyChallenges';
import { Mascot } from '../../components/Mascot';
import { StreakCard } from '../../components/StreakCard';
import { useHaptics } from '../../hooks/useHaptics';
import { SWEEP_BONUS_XP } from '../../lib/daily';
import { checkNewBadges, getBestByRef, getCardStates, getDailyLog, getDailyStatus, getMastery, getSummary } from '../../lib/db';
import { weakestTopics } from '../../lib/quizBuilder';
import { levelInfo } from '../../lib/scoring';
import { isDue } from '../../lib/srs';
import { dayKey, daysBetween } from '../../lib/streak';
import { enter, radius, space, useTheme } from '../../theme';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'GOOD MORNING' : h < 18 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
}

interface NextStep {
  icon: IconName;
  title: string;
  reason: string;
  go: () => void;
}

export default function Home() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { settings } = useSettings();
  const haptics = useHaptics();

  const { data } = useFocusLoad(async () => {
    // Daily status first: finishing every challenge awards XP, which the summary should include.
    const daily = await getDailyStatus(db);
    if (daily.sweptNow) {
      haptics.success();
      showAlert('Clean sweep! 🎉', `All daily challenges done. +${SWEEP_BONUS_XP} XP`);
    }
    const [summary, states, mastery, quick, log, fresh] = await Promise.all([
      getSummary(db),
      getCardStates(db),
      getMastery(db),
      getBestByRef(db, 'quick'),
      getDailyLog(db),
      checkNewBadges(db),
    ]);
    if (fresh.length) {
      const names = fresh.map((id) => BADGES.find((b) => b.id === id)?.title).filter(Boolean);
      showAlert(fresh.length === 1 ? 'New badge unlocked! 🏅' : 'New badges unlocked! 🏅', names.join('\n'));
    }
    const dueCards = flashcards.filter((c) => isDue(states.get(c.id))).length;
    // Next topic to study: in the weakest section, the first topic without a passing quick check.
    const order = weakestTopics(mastery, 6);
    const nextTopic = order.flatMap((s) => TOPICS_MAP.filter((t) => t.section === s)).find((t) => (quick[t.id] ?? 0) < 0.8);
    const active = new Set(log.filter((d) => d.xp > 0).map((d) => d.day));
    const frozen = new Set(log.filter((d) => d.frozen).map((d) => d.day));
    return { summary, dueCards, nextTopic, active, frozen, daily };
  });

  if (!settings.onboarded) return <Redirect href="/onboarding" />;

  if (!data) {
    return (
      <Screen tab title="Ready to study?" subtitle={greeting()}>
        <SkeletonScreen rows={3} />
      </Screen>
    );
  }

  const s = data.summary;
  const lvl = levelInfo(s.xp);
  const todayQs = s.today?.questions ?? 0;
  const studiedToday = (s.today?.xp ?? 0) > 0;
  const dailyDone = !!s.today?.daily_done;
  const daysLeft = settings.examDate ? daysBetween(dayKey(), settings.examDate) : null;
  const today = dayKey();

  const next: NextStep = !dailyDone
    ? { icon: 'bolt', title: 'Daily challenge', reason: '5 questions and a subnet problem, +50 XP', go: () => router.push({ pathname: '/quiz', params: { mode: 'daily' } }) }
    : data.dueCards >= 10
      ? { icon: 'cards', title: `${data.dueCards} flashcards due`, reason: 'Reviewing on time locks them into memory', go: () => router.push('/flashcards') }
      : data.nextTopic
        ? {
            icon: 'book',
            title: data.nextTopic.title,
            reason: 'Next up in your weakest section',
            go: () => router.push({ pathname: '/topic/[id]', params: { id: data.nextTopic!.id } }),
          }
        : { icon: 'bolt', title: 'Weak-spot quiz', reason: 'Built from your most-missed questions', go: () => router.push({ pathname: '/quiz', params: { mode: 'weak' } }) };

  return (
    <Screen
      tab
      title="Ready to study?"
      subtitle={greeting()}
      headerRight={<IconButton icon="cog" label="Settings" onPress={() => router.push('/settings')} />}
    >
      <Animated.View entering={enter(0)}>
        <StreakCard
          streak={s.streak}
          longest={s.longest}
          freezes={s.freezes}
          studiedToday={studiedToday}
          today={today}
          active={data.active}
          frozen={data.frozen}
          onPress={() => router.push('/progress')}
        />
      </Animated.View>

      {/* Today: goal ring + the one recommended next step, then the daily challenges */}
      <SectionHeader title="Today" />
      <Animated.View entering={enter(1)}>
        <Card style={{ padding: space.lg, gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <ProgressRing value={todayQs / settings.dailyGoal} size={76} stroke={8}>
              <Txt variant="headline" style={{ fontVariant: ['tabular-nums'] }}>
                {Math.min(todayQs, settings.dailyGoal)}
              </Txt>
              <Txt variant="caption" tone="secondary">
                of {settings.dailyGoal}
              </Txt>
            </ProgressRing>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="footnote" tone="secondary" weight="600">
                STUDY NEXT
              </Txt>
              <Txt variant="title3">{next.title}</Txt>
              <Txt variant="footnote" tone="secondary">
                {next.reason}
              </Txt>
            </View>
          </View>
          <Button title="Continue studying" icon={next.icon} onPress={next.go} />
        </Card>
      </Animated.View>
      <Animated.View entering={enter(2)}>
        <DailyChallenges challenges={data.daily.challenges} swept={data.daily.swept} />
      </Animated.View>

      <SectionHeader title="Your progress" />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Animated.View entering={enter(2)} style={{ flex: 1 }}>
          <CardButton
            onPress={() => router.push(settings.examDate ? '/plan' : '/settings')}
            accessibilityLabel={daysLeft === null ? 'Set your exam date' : `${daysLeft} days until your exam. Open study plan.`}
            style={{ flex: 1 }}
          >
            <Icon name="calendar" color={colors.accent} />
            <Txt variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
              {daysLeft === null ? '—' : Math.max(0, daysLeft)}
            </Txt>
            <Txt variant="footnote" tone="secondary">
              {daysLeft === null ? 'Set exam date' : daysLeft === 0 ? 'Exam day!' : 'days to exam'}
            </Txt>
          </CardButton>
        </Animated.View>
        <Animated.View entering={enter(3)} style={{ flex: 1 }}>
          <CardButton onPress={() => router.push('/badges')} accessibilityLabel={`Level ${lvl.level}, ${lvl.into} of ${lvl.needed} XP`} style={{ flex: 1 }}>
            <Icon name="star" solid color={colors.warning} />
            <Txt variant="title2">Level {lvl.level}</Txt>
            <ProgressBar value={lvl.into / lvl.needed} height={6} color={colors.warning} />
            <Txt variant="footnote" tone="secondary">
              {lvl.needed - lvl.into} XP to next
            </Txt>
          </CardButton>
        </Animated.View>
      </View>

      <Animated.View entering={enter(3)}>
        <CardButton onPress={() => router.push('/tutor')} accessibilityLabel="Ask Pip, your AI study helper" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Mascot size={58} mood={studiedToday ? 'cheer' : 'happy'} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="headline">Stuck? Ask Pip</Txt>
            <Txt variant="footnote" tone="secondary">
              Your AI study buddy. Ask about any topic and get a simple explanation.
            </Txt>
          </View>
          <Icon name="chevronRight" size={18} color={colors.textTertiary} />
        </CardButton>
      </Animated.View>

      <SectionHeader title="Unwind" />
      <Animated.View entering={enter(4)}>
        <ListGroup>
          <ListRow icon="moon" iconColor={colors.topics[2]} title="Zen break" subtitle="Breathe slowly with a glowing orb" onPress={() => router.push('/zen')} />
          <ListRow icon="sparkles" iconColor={colors.topics[4]} title="Lantern Sky" subtitle="Calm CCNA matching, no timer or score" onPress={() => router.push('/lanterns')} />
        </ListGroup>
      </Animated.View>

      <SectionHeader title="Tools" />
      <Animated.View entering={enter(5)}>
        <ListGroup>
          <ListRow icon="map" title="Study plan" subtitle="Week-by-week, built around your exam date" onPress={() => router.push('/plan')} />
          <ListRow icon="clock" iconColor={colors.warning} title="Focus timer" subtitle="25-minute Pomodoro sessions" onPress={() => router.push('/pomodoro')} />
          <ListRow icon="trophy" iconColor={colors.streak} title="Badges" subtitle="Milestones you’ve earned" onPress={() => router.push('/badges')} />
        </ListGroup>
      </Animated.View>
      <View style={{ height: radius.sm }} />
    </Screen>
  );
}
