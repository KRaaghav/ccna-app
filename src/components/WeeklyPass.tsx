// The weekly pass: a paper ticket that gets a hole punched per goal.

import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { PASS_BONUS_XP, Punch } from '../lib/weekly';
import { radius, space, useTheme } from '../theme';
import { Icon, Pressy, Txt } from './ui';

const PAPER = '#005A9C';
const STUB = '#00477D';
const FAINT = '#CFE4F5';
const HOLE = 46;

const GO: Record<Punch['id'], () => void> = {
  days: () => router.navigate('/'),
  questions: () => router.navigate({ pathname: '/practice', params: { view: 'quizzes' } }),
  cards: () => router.push('/flashcards'),
  subnets: () => router.push({ pathname: '/subnet', params: { kind: 'ipv4' } }),
  stops: () => router.navigate({ pathname: '/practice', params: { view: 'topics' } }),
  minutes: () => router.push('/pomodoro'),
};

function Hole({ punch }: { punch: Punch }) {
  const { colors } = useTheme();
  const r = HOLE / 2 - 2.5;
  const around = 2 * Math.PI * r;
  return (
    <Pressy
      onPress={GO[punch.id]}
      pressScale={0.92}
      hitSlop={2}
      accessibilityLabel={`${punch.title}, ${punch.progress} of ${punch.target}${punch.done ? ', punched' : ''}`}
      style={{ width: '33.33%', alignItems: 'center', gap: 4, paddingVertical: space.xs }}
    >
      <View style={{ width: HOLE, height: HOLE, alignItems: 'center', justifyContent: 'center' }}>
        {punch.done ? (
          // Punched right through: you see the page behind the ticket.
          <Animated.View entering={ZoomIn.springify().damping(12)} style={{ width: HOLE, height: HOLE, borderRadius: HOLE / 2, backgroundColor: colors.background, borderTopWidth: 3, borderColor: STUB, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" solid size={22} color={colors.success} />
          </Animated.View>
        ) : (
          <>
            <Svg width={HOLE} height={HOLE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
              <Circle cx={HOLE / 2} cy={HOLE / 2} r={r} stroke="rgba(255,255,255,0.28)" strokeWidth={5} fill="none" />
              {punch.progress > 0 && <Circle cx={HOLE / 2} cy={HOLE / 2} r={r} stroke="#FFCC1F" strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray={`${around * (punch.progress / punch.target)} ${around}`} />}
            </Svg>
            <Icon name={punch.icon} solid size={21} color="#FFFFFF" />
          </>
        )}
      </View>
      <Txt variant="caption" weight="700" color="#FFFFFF" center maxFontSizeMultiplier={1.3}>
        {punch.title}
      </Txt>
      <Txt variant="caption" color={FAINT} center maxFontSizeMultiplier={1.3} style={{ marginTop: -4, fontVariant: ['tabular-nums'] }}>
        {punch.progress} of {punch.target}
      </Txt>
    </Pressy>
  );
}

export function WeeklyPass({ punches, full, daysLeft }: { punches: Punch[]; full: boolean; daysLeft: number }) {
  const { colors } = useTheme();
  const done = punches.filter((p) => p.done).length;
  const notch = { position: 'absolute' as const, bottom: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.background, zIndex: 1 };
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: PAPER }}>
      <View style={{ backgroundColor: STUB, paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm, zIndex: 1 }}>
        <View style={{ flex: 1 }}>
          <Txt variant="title2" color="#FFFFFF" accessibilityRole="header">
            Weekly pass
          </Txt>
          <Txt variant="footnote" color={FAINT}>
            {full ? 'Filled. A new pass starts Monday.' : daysLeft === 1 ? 'Six goals for this week. Last day.' : `Six goals for this week. ${daysLeft} days left.`}
          </Txt>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Txt variant="title2" color="#FFCC1F">
            {full ? 'Full' : `${done} of ${punches.length}`}
          </Txt>
          <Txt variant="footnote" color={FAINT}>
            {full ? `+${PASS_BONUS_XP} XP earned` : `+${PASS_BONUS_XP} XP`}
          </Txt>
        </View>
        <View style={[notch, { left: -11 }]} />
        <View style={[notch, { right: -11 }]} />
        <View style={{ position: 'absolute', left: 18, right: 18, bottom: -1, borderBottomWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.45)' }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: space.sm }}>
        {punches.map((p) => (
          <Hole key={p.id} punch={p} />
        ))}
      </View>
    </View>
  );
}
