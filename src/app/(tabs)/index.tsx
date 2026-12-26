// Home: one thing to do next, every way to study, today's goals, and the exam as a line map.

import { Redirect, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { BreakTiles } from '../../components/BreakTiles';
import { DailyChallenges } from '../../components/DailyChallenges';
import { FeatureGrid } from '../../components/FeatureGrid';
import { LineMap } from '../../components/LineMap';
import { HowItWorks } from '../../components/HowItWorks';
import { ResumeCard } from '../../components/ResumeCard';
import { Reward, RewardModal } from '../../components/RewardModal';
import { MusicButton } from '../../components/Sound';
import { StreakBanner } from '../../components/StreakBanner';
import { useStreakCelebration } from '../../components/StreakCelebration';
import { Button, Card, Columns, Icon, IconButton, IconName, ListGroup, ListRow, ProgressBar, Screen, SectionHeader, SkeletonScreen, Txt } from '../../components/ui';
import { SECTIONS, TOPICS_MAP } from '../../data/blueprint';
import { LABS } from '../../data/labs';
import flashcards from '../../data/flashcards.json';
import { BUNDLED_QUESTIONS } from '../../data/questions';
import { useFocusLoad } from '../../hooks/useLoad';
import { useSettings } from '../../hooks/useSettings';
import { BADGES } from '../../lib/badges';
import { SWEEP_BONUS_XP } from '../../lib/daily';
import { checkNewBadges, checkNewGear, getAllPaused, getAnswerHistory, getBestByRef, getCardStates, getDailyStatus, getLockerStats, getMastery, getSubnetStats, getSummary, getWeeklyPass, getLabsDone } from '../../lib/db';
import { weakestTopics } from '../../lib/quizBuilder';
import { nextUnlock, outfitFrom } from '../../lib/locker';
import { parseExamRef } from '../../lib/mockExam';
import { dueReviews } from '../../lib/review';
import { sortCards } from '../../lib/srs';
import { dayKey, daysBetween } from '../../lib/streak';
import { dark, enter, radius, space, TILES, useTheme } from '../../theme';

/** The six exam lines meeting at what's next. */
function SixLines({ icon }: { icon: IconName }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: 92, alignSelf: 'stretch', minHeight: 84, alignItems: 'center', justifyContent: 'center', marginRight: -space.lg, marginTop: -space.lg }}>
      <Svg width={92} height={104} viewBox="0 0 92 104" style={{ position: 'absolute', right: 0, top: 0 }}>
        {dark.topics.map((c, i) => (
          <Path key={c} d={`M${6 + i * 9} 0V${66 - i * 7}Q${6 + i * 9} ${98 - i * 9} ${36 + i * 8} ${98 - i * 9}H92`} stroke={c} strokeWidth={6} fill="none" />
        ))}
      </Svg>
      <View style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 4, borderColor: colors.hero, backgroundColor: colors.cta, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} solid size={28} color={colors.onCta} />
      </View>
    </View>
  );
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
  const { width } = useWindowDimensions();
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
    const pass = await getWeeklyPass(db); // fills the pass and awards its XP
    const [summary, states, mastery, quick, fresh] = await Promise.all([
      getSummary(db),
      getCardStates(db),
      getMastery(db),
      getBestByRef(db, 'quick'),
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
    const exams = Object.entries(await getBestByRef(db, 'exam')).filter(([ref]) => parseExamRef(ref)?.level !== 'easier');
    const bestExam = exams.length ? Math.round(Math.max(...exams.map(([, v]) => v)) * 100) : null;
    const labsDone = await getLabsDone(db);
    const subnets = (await getSubnetStats(db)).solved;
    // Covers sessions that don't end on the results screen (flashcards, subnets, labs).
    if (settings.onboarded) await check();
    return { summary, dueCards, nextTopic, bestExam, labs: LABS.filter((l) => labsDone.has(l.id)).length, subnets, daily, quick, paused, nextGear: nextUnlock(await getLockerStats(db)), dueQuestions: dueReviews(await getAnswerHistory(db)).length };
  });

  if (!settings.onboarded) return <Redirect href="/onboarding" />;

  if (!data) {
    return (
      <Screen tab band={TILES[0]} title="Uplink">
        <SkeletonScreen rows={3} />
      </Screen>
    );
  }

  const s = data.summary;
  const todayQs = s.today?.questions ?? 0;
  const studiedToday = (s.today?.xp ?? 0) > 0;
  const dailyDone = !!s.today?.daily_done;
  const daysLeft = settings.examDate ? daysBetween(dayKey(), settings.examDate) : null;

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

  const passed = TOPICS_MAP.filter((t) => (data.quick[t.id] ?? 0) >= 0.8).length;
  const study = (view: string) => router.navigate({ pathname: '/practice', params: { view } });
  const goalLeft = Math.max(0, settings.dailyGoal - todayQs);

  return (
    <Screen
      tab
      wide
      band={TILES[0]}
      title="Uplink"
      headerRight={
        <>
          {width >= 350 && <MusicButton color="#FFFFFF" />}
          <IconButton icon="search" solid label="Search" color="#FFFFFF" onPress={() => router.push('/search')} />
          <IconButton icon="cog" solid label="Settings" color="#FFFFFF" onPress={() => router.push('/settings')} />
        </>
      }
    >
      {/* One at a time: the streak first, then any badges. */}
      {celebration ?? (reward && !closing && <RewardModal {...reward} onClose={() => setReward(null)} />)}
      {data.paused && <ResumeCard paused={data.paused} onChange={reload} />}

      <Columns
        left={
          <>
            <Animated.View entering={enter(0)} style={{ borderRadius: radius.lg, backgroundColor: colors.hero, padding: space.lg, gap: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="subhead" weight="700" color={colors.cta}>
                    Up next
                  </Txt>
                  <Txt variant="title1" color={colors.onHero}>
                    {next.title}
                  </Txt>
                  <Txt variant="subhead" color={colors.heroMuted}>
                    {next.reason}
                  </Txt>
                </View>
                <SixLines icon={next.icon} />
              </View>
              <Button title="Start" iconRight="arrowRight" accessibilityHint={next.title} onPress={next.go} />
              <View style={{ gap: 6 }}>
                <ProgressBar value={todayQs / settings.dailyGoal} height={8} color={colors.cta} track="rgba(255,255,255,0.18)" label="Daily goal" />
                <Txt variant="footnote" color={colors.heroMuted}>
                  {goalLeft ? `${todayQs} of ${settings.dailyGoal} questions today` : `Daily goal reached, ${todayQs} questions today`}
                </Txt>
              </View>
            </Animated.View>

            <StreakBanner streak={s.streak} studiedToday={studiedToday} />

            <SectionHeader title="Ways to study" />
            <FeatureGrid
              items={[
                { title: 'Lessons', color: TILES[0], icon: 'book', status: `${passed} of ${TOPICS_MAP.length} topics passed`, go: () => study('topics') },
                { title: 'Quizzes', color: TILES[1], icon: 'question', status: data.dueQuestions ? `${data.dueQuestions} to try again` : `${BUNDLED_QUESTIONS.length.toLocaleString('en-US')} questions`, go: () => study('quizzes') },
                { title: 'Mock exams', color: TILES[4], icon: 'clipboardCheck', status: data.bestExam === null ? '100 questions, timed' : `Best score ${data.bestExam}%`, go: () => study('exams') },
                { title: 'Labs', color: TILES[2], icon: 'terminal', status: `${data.labs} of ${LABS.length} done`, go: () => router.navigate('/lab') },
                { title: 'Flashcards', color: TILES[3], icon: 'cards', status: data.dueCards ? `${data.dueCards} to review` : `${flashcards.length} cards`, go: () => router.navigate('/cards') },
                { title: 'Subnetting', color: TILES[5], icon: 'calculator', status: data.subnets ? `${data.subnets} solved` : 'IPv4, VLSM and IPv6', go: () => router.push('/subnet') },
              ]}
            />

            <DailyChallenges challenges={data.daily.challenges} swept={data.daily.swept} />
          </>
        }
        right={
          <>
            <Card style={{ gap: 0, paddingHorizontal: 0, overflow: 'hidden' }}>
              <View style={{ paddingHorizontal: space.md, gap: 2, paddingBottom: space.sm }}>
                <Txt variant="title2" accessibilityRole="header">
                  Your route to exam day
                </Txt>
                <Txt variant="subhead" tone="secondary">
                  {daysLeft === null ? 'Tap a line to open that section.' : daysLeft > 0 ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} to go. Tap a line to open that section.` : 'Tap a line to open that section.'}
                </Txt>
              </View>
              <LineMap
                passed={(id) => (data.quick[id] ?? 0) >= 0.8}
                next={data.nextTopic}
                onSection={(id) => router.push({ pathname: '/section/[id]', params: { id: String(id) } })}
                onTopic={(id) => router.push({ pathname: '/topic/[id]', params: { id } })}
                onExam={() => router.push(settings.examDate ? '/plan' : '/settings')}
              />
              <View style={{ paddingHorizontal: space.md, paddingTop: space.xs }}>
                <HowItWorks
                  title="How to read the map"
                  points={[
                    'Each colored line is one of the six exam sections. Each stop on it is a topic.',
                    'Get 4 of 5 right on a topic’s quick check and its stop fills in.',
                    'The highlighted stop is the one we suggest next.',
                  ]}
                />
              </View>
            </Card>

            <SectionHeader title="Help and planning" />
            <ListGroup>
              <ListRow icon="chat" title="Ask Pip" subtitle="Ask about any topic, command or port" onPress={() => router.push('/tutor')} />
              <ListRow icon="calendar" title="Study plan" subtitle={daysLeft === null ? 'Set your exam date to build one' : 'Week by week, up to your exam'} onPress={() => router.push('/plan')} />
              <ListRow icon="wrench" title="Calculators and cheat sheet" subtitle="Subnets, binary, wildcards, ports, commands" onPress={() => router.push('/toolbox')} />
              <ListRow icon="clock" title="Focus timer" subtitle="25 minutes of work, then a break" onPress={() => router.push('/pomodoro')} />
            </ListGroup>

            <SectionHeader title="Take a break" />
            <BreakTiles outfit={outfitFrom(settings)} next={data.nextGear} />
          </>
        }
      />
    </Screen>
  );
}
