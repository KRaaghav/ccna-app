// Pieces of the Progress tab: the ride to Exam day, the study calendar, the
// numbers log and the mastery lines.

import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, Easing } from 'react-native-reanimated';
import { CalendarDay } from '../lib/calendar';
import { PASS_PERCENT } from '../lib/scoring';
import { inkOn, space, useTheme } from '../theme';
import { CountUp, Icon, IconName, Pressy, ProgressBar, Txt } from './ui';

/** Readiness as a train on its way to Exam day, with the pass mark as a stop. */
export function ReadinessLine({ readiness, title, body }: { readiness: number; title: string; body: string }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    const to = Math.min(100, readiness) / 100;
    x.set(reduce ? to : withDelay(250, withTiming(to, { duration: 1300, easing: Easing.inOut(Easing.cubic) })));
  }, [readiness, reduce, x]);
  const END = 34;
  const run = Math.max(0, width - END);
  const train = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * run }] }));
  const done = useAnimatedStyle(() => ({ width: x.get() * run + 14 }));
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <CountUp to={readiness} suffix="%" duration={1300} delay={250} variant="largeTitle" color={colors.cta} maxFontSizeMultiplier={1.1} style={{ fontSize: 68, lineHeight: 76 }} accessibilityLabel={`Exam readiness ${readiness} percent`} />
        <View style={{ flex: 1 }}>
          <Txt variant="footnote" weight="700" color={colors.heroMuted}>
            Exam readiness
          </Txt>
          <Txt variant="title2" color={colors.onHero}>
            {title}
          </Txt>
        </View>
      </View>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: 66 }} accessible={false}>
        <View style={{ position: 'absolute', top: 12, left: 0, right: 10, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.22)' }} />
        <Animated.View style={[{ position: 'absolute', top: 12, left: 0, height: 10, borderRadius: 5, backgroundColor: '#1DB87A' }, done]} />
        {width > 0 && (
          <>
            <View style={{ position: 'absolute', left: (PASS_PERCENT / 100) * run + 6, top: 9, width: 16, height: 16, borderRadius: 8, borderWidth: 4, borderColor: '#FFFFFF', backgroundColor: colors.hero }} />
            <Txt variant="caption" weight="700" color={colors.onHero} center maxFontSizeMultiplier={1.2} style={{ position: 'absolute', left: (PASS_PERCENT / 100) * run - 60 + 14, width: 120, top: 40 }}>
              Aim for {PASS_PERCENT}%
            </Txt>
            <View style={{ position: 'absolute', right: 0, top: 5, width: 24, height: 24, borderRadius: 8, backgroundColor: colors.hero, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="flag" solid size={11} color="#FFFFFF" />
            </View>
            <Animated.View style={[{ position: 'absolute', left: 0, top: 6, width: 30, height: 22, borderRadius: 8, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: colors.cta }, train]} />
          </>
        )}
      </View>
      <Txt variant="footnote" color={colors.heroMuted}>
        {body}
      </Txt>
    </View>
  );
}

const FLAME = ['#FFD9B0', '#FFB066', '#FF7A1A', '#D94A00'];
const FLAME_DARK = ['#5C3417', '#9A4B12', '#E5680F', '#FFA45C'];
const ICE = '#7CCBF2';

/** One square per day, hotter for more XP. */
export function StudyCalendar({ weeks }: { weeks: CalendarDay[][] }) {
  const { colors, isDark } = useTheme();
  const heat = isDark ? FLAME_DARK : FLAME;
  const days = weeks.flat();
  const studied = days.filter((d) => d.level > 0).length;
  const today = days.filter((d) => !d.future).at(-1)?.day;
  const month = (day: string) => new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, 1).toLocaleDateString(undefined, { month: 'short' });
  const swatch = (c: string) => <View key={c} style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: c }} />;
  return (
    <View style={{ gap: space.sm }}>
      <View accessible accessibilityRole="image" accessibilityLabel={`Study calendar. You studied on ${studied} of the last ${days.filter((d) => !d.future).length} days.`} style={{ flexDirection: 'row', gap: 4 }}>
        {weeks.map((w, i) => {
          const label = i === 0 ? '' : w[0].day.slice(5, 7) !== weeks[i - 1][0].day.slice(5, 7) ? month(w[0].day) : '';
          return (
            <View key={w[0].day} style={{ flex: 1, gap: 4 }}>
              <View style={{ height: 18 }}>
                {/* Wider than its column, so the month name isn't cut off. */}
                <View style={{ position: 'absolute', left: 0, width: 44 }}>
                  <Txt variant="caption" tone="secondary" maxFontSizeMultiplier={1.1}>
                    {label}
                  </Txt>
                </View>
              </View>
              {w.map((d) => (
                <View
                  key={d.day}
                  style={{
                    aspectRatio: 1,
                    borderRadius: 5,
                    backgroundColor: d.future ? 'transparent' : d.frozen ? ICE : d.level ? heat[d.level - 1] : colors.surfaceMuted,
                    borderWidth: d.day === today ? 2 : 0,
                    borderColor: colors.text,
                  }}
                />
              ))}
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Txt variant="caption" tone="secondary">
          Less
        </Txt>
        {[colors.surfaceMuted, ...heat].map(swatch)}
        <Txt variant="caption" tone="secondary">
          More
        </Txt>
        <View style={{ flex: 1 }} />
        {swatch(ICE)}
        <Txt variant="caption" tone="secondary">
          Streak freeze
        </Txt>
      </View>
    </View>
  );
}

export interface LogEntry {
  icon: IconName;
  color: string;
  value: string | number;
  label: string;
}

/** The numbers, as a plain two-column log instead of a wall of boxes. */
export function NumbersLog({ entries }: { entries: LogEntry[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 3, borderTopColor: colors.text }}>
      {entries.map((e) => (
        <View key={e.label} accessible accessibilityLabel={`${e.label}: ${e.value}`} style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, borderBottomWidth: 2, borderBottomColor: colors.border }}>
          <Icon name={e.icon} solid size={26} color={e.color} />
          <View style={{ flex: 1 }}>
            <Txt variant="title2" numberOfLines={1} adjustsFontSizeToFit style={{ fontVariant: ['tabular-nums'] }}>
              {e.value}
            </Txt>
            <Txt variant="footnote" tone="secondary" numberOfLines={1}>
              {e.label}
            </Txt>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Mastery per section, weakest first. */
export function MasteryLines({ rows, onOpen }: { rows: { id: number; title: string; mastery: number; color: string }[]; onOpen: (id: number) => void }) {
  return (
    <View>
      {rows.map((r) => (
        <Pressy key={r.id} onPress={() => onOpen(r.id)} haptic="light" pressScale={0.98} hitSlop={0} accessibilityLabel={`${r.title}, ${r.mastery} percent mastery`} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, paddingVertical: 10 }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: r.color, alignItems: 'center', justifyContent: 'center' }}>
            <Txt variant="headline" weight="800" color={inkOn(r.color)} maxFontSizeMultiplier={1.1}>
              {r.id}
            </Txt>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', gap: space.xs }}>
              <Txt variant="headline" style={{ flex: 1 }}>
                {r.title}
              </Txt>
              <Txt variant="headline" weight="800" style={{ fontVariant: ['tabular-nums'] }}>
                {r.mastery}%
              </Txt>
            </View>
            <ProgressBar value={r.mastery / 100} height={11} color={r.color} label={`${r.title} mastery`} />
          </View>
        </Pressy>
      ))}
    </View>
  );
}
