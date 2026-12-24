// Home: the exam as a line map, the next stop, today's challenges, streak and tools.

import { Redirect, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { DailyChallenges } from '../../components/DailyChallenges';
import { Flame } from '../../components/Flame';
import { PipStage } from '../../components/PipStage';
import { QuietPanel } from '../../components/quiet/QuietPanel';
import { LineMap } from '../../components/LineMap';
import { HowItWorks } from '../../components/HowItWorks';
import { Mascot } from '../../components/Mascot';
import { ResumeCard } from '../../components/ResumeCard';
import { Reward, RewardModal } from '../../components/RewardModal';
import { WeeklyPass } from '../../components/WeeklyPass';
import { StreakCard } from '../../components/StreakCard';
import { useStreakCelebration } from '../../components/StreakCelebration';
import { Button, Columns, CardButton, Icon, IconButton, IconName, ListGroup, ListRow, Pressy, ProgressBar, Screen, SectionHeader, SkeletonScreen, Txt } from '../../components/ui';
import { SECTIONS, TOPICS_MAP } from '../../data/blueprint';
import flashcards from '../../data/flashcards.json';
import { useFocusLoad } from '../../hooks/useLoad';
import { useSettings } from '../../hooks/useSettings';
import { BADGES } from '../../lib/badges';
import { SWEEP_BONUS_XP } from '../../lib/daily';
import { checkNewBadges, checkNewGear, getAllPaused, getAnswerHistory, getBestByRef, getCardStates, getDailyLog, getDailyStatus, getLockerStats, getMastery, getSummary, getWeeklyPass } from '../../lib/db';
import { weakestTopics } from '../../lib/quizBuilder';
import { nextUnlock, outfitFrom } from '../../lib/locker';
import { dueReviews } from '../../lib/review';
import { levelInfo } from '../../lib/scoring';
import { sortCards } from '../../lib/srs';
import { dayKey, daysBetween } from '../../lib/streak';
import { daysLeftInWeek } from '../../lib/weekly';
import { enter, GUTTER, space, useTheme } from '../../theme';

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
  const [reward, setReward] = useState<Reward | null>(null);
  // iOS can drop a modal that opens while another is still closing, so leave a gap.
  const [closing, setClosing] = useState(false);
  const { check, celebration } = useStreakCelebration(() => {
    setClosing(true);
    setTimeout(() => setClosing(false), 500);
  });

  const { data, reload } = useFocusLoad(async () => {
    // Daily status first: finishing every challenge awards XP, which the summary should include.
    const daily = await getDailyStatus(db);
    const pass = await getWeeklyPass(db);
    const [summary, states, mastery, quick, log, fresh] = await Promise.all([
      getSummary(db),
      getCardStates(db),
      getMastery(db),
      getBestByRef(db, 'quick'),
      getDailyLog(db),
      checkNewBadges(db),
    ]);
    const paused = (await getAllPaused(db))[0];
    const gear = await checkNewGear(db);
    if (fresh.length || gear.length || daily.sweptNow || pass.filledNow)
      setReward({ badges: BADGES.filter((b) => fresh.includes(b.id)), gear, sweepXp: daily.sweptNow ? SWEEP_BONUS_XP : undefined, passFilled: pass.filledNow });
    const dueCards = sortCards(flashcards, states).review.length;
    // Next topic to study: in the weakest section, the first topic without a passing quick check.
    const order = weakestTopics(mastery, 6);
    const nextTopic = order.flatMap((s) => TOPICS_MAP.filter((t) => t.section === s)).find((t) => (quick[t.id] ?? 0) < 0.8);
    const active = new Set(log.filter((d) => d.xp > 0).map((d) => d.day));
    const frozen = new Set(log.filter((d) => d.frozen).map((d) => d.day));
    // Covers sessions that don't end on the results screen (flashcards, subnets, labs).
    if (settings.onboarded) await check();
    return { summary, dueCards, nextTopic, active, frozen, daily, quick, pass, paused, nextGear: nextUnlock(await getLockerStats(db)), dueQuestions: dueReviews(await getAnswerHistory(db)).length };
  });

  if (!settings.onboarded) return <Redirect href="/onboarding" />;

  if (!data) {
    return (
      <Screen tab title="Uplink">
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
    ? { icon: 'bolt', title: 'Daily challenge', reason: '5 questions and a subnet problem, +50 XP', go: () => router.push({ pathname: '/quiz', params: { mode: 'daily', ...(data.paused?.params.mode === 'daily' ? { resume: '1' } : {}) } }) }
    : data.dueQuestions >= 5
      ? { icon: 'refresh', title: 'Catch-up quiz', reason: `${data.dueQuestions} questions you got wrong on an earlier day are ready to try again`, go: () => router.push({ pathname: '/quiz', params: { mode: 'smart' } }) }
      : data.dueCards >= 10
      ? { icon: 'cards', title: `${data.dueCards} flashcards to review`, reason: 'Reviewing on time locks them into memory', go: () => router.push('/flashcards') }
      : data.nextTopic
        ? {
            icon: 'book',
            title: data.nextTopic.title,
            reason: `Next stop, ${SECTIONS.find((x) => x.id === data.nextTopic!.section)?.title} line`,
            go: () => router.push({ pathname: '/topic/[id]', params: { id: data.nextTopic!.id } }),
          }
        : { icon: 'bolt', title: 'Catch-up quiz', reason: '15 questions from the topics you score lowest on', go: () => router.push({ pathname: '/quiz', params: { mode: 'smart' } }) };

  const goalLeft = Math.max(0, settings.dailyGoal - todayQs);

  return (
    <Screen tab wide>
      {/* One at a time: the streak first, then any badges. */}
      {celebration ?? (reward && !closing && <RewardModal {...reward} onClose={() => setReward(null)} />)}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
        <Txt variant="largeTitle" accessibilityRole="header" maxFontSizeMultiplier={1.5} style={{ flex: 1 }}>
          Uplink
        </Txt>
        <Pressy onPress={() => router.push('/progress')} accessibilityLabel={`${s.streak} day streak`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.xs }}>
          <Flame size={26} lit={studiedToday && s.streak > 0} />
          <Txt variant="title3" style={{ fontVariant: ['tabular-nums'] }}>
            {s.streak}
          </Txt>
        </Pressy>
        <IconButton icon="search" solid label="Search" color={colors.textSecondary} onPress={() => router.push('/search')} />
        <IconButton icon="cog" solid label="Settings" color={colors.textSecondary} onPress={() => router.push('/settings')} />
      </View>

      <Columns
 left={<>
      <Animated.View entering={enter(0)} style={{ marginHorizontal: -GUTTER, marginTop: -space.xs }}>
        <LineMap
          passed={(id) => (data.quick[id] ?? 0) >= 0.8}
          next={data.nextTopic}
          onSection={(id) => router.push({ pathname: '/section/[id]', params: { id: String(id) } })}
          onTopic={(id) => router.push({ pathname: '/topic/[id]', params: { id } })}
          onExam={() => router.push(settings.examDate ? '/plan' : '/settings')}
        />
      </Animated.View>

      <HowItWorks
        title="How to read the map"
        points={[
          'Each colored line is one of the six exam sections. Each stop on it is a topic.',
          'Get 4 of 5 right on a topic’s quick check and its stop fills in.',
          'Tap a line to see its topics. The highlighted stop is the one we suggest next.',
        ]}
      />

      <View style={{ marginHorizontal: -GUTTER, backgroundColor: colors.hero, padding: space.lg, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="title1" color={colors.onHero}>
              {next.title}
            </Txt>
            <Txt variant="subhead" color={colors.heroMuted}>
              {next.reason}
            </Txt>
          </View>
          <Icon name={next.icon} solid size={40} color={colors.cta} />
        </View>
        <Button title="Continue studying" iconRight="arrowRight" onPress={next.go} />
        <View style={{ gap: 6, marginTop: 2 }}>
          <ProgressBar value={todayQs / settings.dailyGoal} height={10} color={colors.cta} track="rgba(255,255,255,0.18)" label="Daily goal" />
          <Txt variant="footnote" color={colors.heroMuted}>
            {goalLeft ? `${todayQs} of ${settings.dailyGoal} questions today` : `Daily goal reached, ${todayQs} questions today`}
          </Txt>
        </View>
      </View>

      {data.paused && <ResumeCard paused={data.paused} onChange={reload} />}

</>}
 right={<>
      <Animated.View entering={enter(1)}>
        <DailyChallenges challenges={data.daily.challenges} swept={data.daily.swept} />
      </Animated.View>

      <WeeklyPass punches={data.pass.punches} full={data.pass.full} daysLeft={daysLeftInWeek(today)} />

      <Animated.View entering={enter(2)}>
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
        <HowItWorks
          title="How streaks and freezes work"
          points={[
            'Do anything that earns XP, even one question, and the day counts.',
            'Every 7 days in a row earns a freeze. You can hold 2.',
            'Miss a day and a freeze is used for you, so your streak survives.',
          ]}
        />
      </Animated.View>

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <CardButton
          onPress={() => router.push(settings.examDate ? '/plan' : '/settings')}
          accessibilityLabel={daysLeft === null ? 'Set your exam date' : `${daysLeft} days until your exam. Open study plan.`}
          style={{ flex: 1 }}
        >
          <Icon name="calendar" solid size={28} color={colors.topics[1]} />
          <Txt variant="largeTitle" style={{ fontVariant: ['tabular-nums'] }}>
            {daysLeft === null ? '—' : Math.max(0, daysLeft)}
          </Txt>
          <Txt variant="subhead" tone="secondary">
            {daysLeft === null ? 'Set exam date' : daysLeft === 0 ? 'Exam day!' : 'days to exam'}
          </Txt>
        </CardButton>
        <CardButton onPress={() => router.push('/badges')} accessibilityLabel={`Level ${lvl.level}, ${lvl.into} of ${lvl.needed} XP`} style={{ flex: 1 }}>
          <Icon name="star" solid size={28} color={colors.topics[3]} />
          <Txt variant="title1" style={{ lineHeight: 41 }}>
            Level {lvl.level}
          </Txt>
          <ProgressBar value={lvl.into / lvl.needed} height={8} color={colors.topics[3]} label="Level progress" />
          <Txt variant="footnote" tone="secondary">
            {lvl.needed - lvl.into} XP to next
          </Txt>
        </CardButton>
      </View>

</>}
 />
<Columns
 left={<>
      <Pressy
        onPress={() => router.push('/tutor')}
        pressScale={0.98}
        accessibilityLabel="Ask Pip, your study helper"
        style={{ marginHorizontal: -GUTTER, backgroundColor: colors.cta, paddingHorizontal: space.lg, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.md }}
      >
        <Mascot size={74} mood={studiedToday ? 'cheer' : 'happy'} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="title2" color={colors.onCta}>
            Stuck? Ask Pip
          </Txt>
          <Txt variant="subhead" color={colors.onCta}>
            Get any topic explained simply
          </Txt>
        </View>
        <Icon name="arrowRight" solid size={24} color={colors.onCta} />
      </Pressy>

      <QuietPanel />

</>}
 right={<>
      <Pressy onPress={() => router.push('/locker')} pressScale={0.99} accessibilityLabel={`Pip’s locker. ${data.nextGear ? `Next: ${data.nextGear.title}. ${data.nextGear.how}` : 'Everything earned'}`} style={{ marginHorizontal: -GUTTER, marginTop: -space.md, justifyContent: 'flex-start' }}>
        <PipStage outfit={outfitFrom(settings)} height={190} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, paddingHorizontal: GUTTER, backgroundColor: colors.surface }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="title2">Pip’s locker</Txt>
            <Txt variant="subhead" tone="secondary">
              {data.nextGear ? `${data.nextGear.how} to earn the ${data.nextGear.title.toLowerCase()}` : 'You’ve earned everything. Try a new look.'}
            </Txt>
          </View>
          <Icon name="arrowRight" solid size={24} color={colors.text} />
        </View>
      </Pressy>

      <SectionHeader title="Tools" />
      <ListGroup>
        <ListRow icon="map" iconColor={colors.topics[0]} title="Study plan" subtitle="Week by week, built around your exam date" onPress={() => router.push('/plan')} />
        <ListRow icon="clock" iconColor={colors.topics[1]} title="Focus timer" subtitle="25-minute Pomodoro sessions" onPress={() => router.push('/pomodoro')} />
        <ListRow icon="trophy" iconColor={colors.topics[2]} title="Badges" subtitle="Milestones you’ve earned" onPress={() => router.push('/badges')} />
      </ListGroup>
</>}
 />
    </Screen>
  );
}
