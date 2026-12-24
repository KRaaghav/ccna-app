import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button, EmptyState, Icon, Pressy, Screen, SkeletonScreen, Txt } from '../components/ui';
import { useFocusLoad } from '../hooks/useLoad';
import { useSettings } from '../hooks/useSettings';
import { getMastery } from '../lib/db';
import { dayKey } from '../lib/streak';
import { buildStudyPlan } from '../lib/studyPlan';
import { TOPIC_IDS, TOPICS } from '../lib/types';
import { GUTTER, radius, space, topicColor, useTheme } from '../theme';

/** "2026-03-09" as "Mar 9". */
function dayLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function Plan() {
  const db = useSQLiteContext();
  const { settings } = useSettings();
  const { colors } = useTheme();
  const [open, setOpen] = useState(0);
  const { data: mastery } = useFocusLoad(() => getMastery(db));

  if (!settings.examDate) {
    return (
      <Screen>
        <EmptyState icon="calendar" title="Set your exam date" body="Your plan is built from your exam date and weekly study hours." actionLabel="Open Settings" onAction={() => router.push('/settings')} />
      </Screen>
    );
  }
  if (!mastery) {
    return (
      <Screen>
        <SkeletonScreen rows={4} />
      </Screen>
    );
  }

  const plan = buildStudyPlan(dayKey(), settings.examDate, settings.hoursPerWeek, mastery);
  const hours = TOPIC_IDS.map((t) => ({ t, h: plan.topicHours[t] })).filter((x) => x.h > 0);

  return (
    <Screen>
      <View style={{ margin: -GUTTER, marginBottom: 0, padding: space.lg, gap: space.md, backgroundColor: colors.hero }}>
        <View>
          <Txt variant="largeTitle" color={colors.onHero} accessibilityRole="header">
            {plan.weeksLeft} week{plan.weeksLeft === 1 ? '' : 's'} to go
          </Txt>
          <Txt variant="callout" color={colors.heroMuted}>
            {settings.hoursPerWeek} hours a week. Weaker sections get more time, and the plan changes as you improve.
          </Txt>
        </View>
        {hours.length > 0 && (
          <>
            <View accessible accessibilityLabel={hours.map((x) => `${TOPICS[x.t].name}: ${x.h} hours`).join('. ')} style={{ flexDirection: 'row', height: 26, borderRadius: 8, overflow: 'hidden', gap: 2 }}>
              {hours.map((x) => (
                <View key={x.t} style={{ flex: x.h, backgroundColor: topicColor(colors, x.t) }} />
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 }}>
              {hours.map((x) => (
                <View key={x.t} style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: topicColor(colors, x.t) }} />
                  <Txt variant="footnote" color={colors.onHero} style={{ flexShrink: 1 }}>
                    {TOPICS[x.t].short}, {x.h} h
                  </Txt>
                </View>
              ))}
            </View>
          </>
        )}
        <Button size="md" kind="secondary" title="Change hours or date" onPress={() => router.push('/settings')} />
      </View>

      <View>
        {plan.weeks.map((w, i) => {
          const isOpen = open === i;
          const color = topicColor(colors, w.focus[0]);
          const last = i === plan.weeks.length - 1;
          return (
            <View key={w.week} style={{ flexDirection: 'row', gap: space.sm }}>
              <View style={{ width: 32, alignItems: 'center' }}>
                <View style={{ position: 'absolute', top: i ? 0 : 26, bottom: 0, width: 9, backgroundColor: color }} />
                <View style={{ marginTop: 16, width: i ? 24 : 32, height: i ? 24 : 32, borderRadius: 16, borderWidth: i ? 4 : 5, borderColor: colors.text, backgroundColor: i ? colors.background : colors.cta }} />
              </View>
              <Pressy
                onPress={() => setOpen(isOpen ? -1 : i)}
                haptic="selection"
                pressScale={0.99}
                accessibilityLabel={`Week ${w.week}, ${last ? 'final review' : w.focus.map((t) => TOPICS[t].name).join(' and ')}`}
                accessibilityState={{ expanded: isOpen }}
                style={{ flex: 1, paddingVertical: space.sm, gap: space.xs }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                  <View style={{ flex: 1 }}>
                    <Txt variant="headline">
                      {i === 0 ? 'This week' : `Week ${w.week}`}
                      {last ? ', final review' : ''}
                    </Txt>
                    <Txt variant="footnote" tone="secondary">
                      {dayLabel(w.startDay)}, {w.focus.map((t) => TOPICS[t].short).join(' and ')}
                    </Txt>
                  </View>
                  <Icon name={isOpen ? 'chevronUp' : 'chevronDown'} size={20} color={colors.textSecondary} />
                </View>
                {isOpen && (
                  <Animated.View entering={FadeInDown.duration(200)} style={{ gap: 6 }}>
                    {w.tasks.map((task) => (
                      <View key={task} style={{ flexDirection: 'row', gap: space.xs }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: color }} />
                        <Txt variant="callout" style={{ flex: 1 }}>
                          {task}
                        </Txt>
                      </View>
                    ))}
                  </Animated.View>
                )}
              </Pressy>
            </View>
          );
        })}
        <View style={{ alignSelf: 'stretch', backgroundColor: colors.cta, borderWidth: 4, borderColor: colors.text, borderRadius: radius.lg, padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="flag" solid size={28} color={colors.onCta} />
          <Txt variant="title3" color={colors.onCta} style={{ flex: 1 }}>
            Exam day, {dayLabel(settings.examDate)}
          </Txt>
        </View>
      </View>
    </Screen>
  );
}
