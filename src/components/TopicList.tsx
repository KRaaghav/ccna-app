// Every exam section with its topics folded inside, so any lesson is two taps away.

import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SECTIONS, topicsForSection } from '../data/blueprint';
import { inkOn, radius, space, topicColor, useTheme } from '../theme';
import { SectionDot } from './SectionDot';
import { Columns, Icon, Pressy, ProgressBar, Txt } from './ui';

const PASS = 0.8;

export function TopicList({ quick, start }: { quick: Record<string, number>; /** The section to open first. */ start?: number }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState<number | null>(start ?? 1);
  const section = (s: (typeof SECTIONS)[number]) => {
        const color = topicColor(colors, s.id);
        const topics = topicsForSection(s.id);
        const passed = topics.filter((t) => (quick[t.id] ?? 0) >= PASS).length;
        const isOpen = open === s.id;
        return (
          <View key={s.id} style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' }}>
            <Pressy
              onPress={() => setOpen(isOpen ? null : s.id)}
              pressScale={0.99}
              accessibilityLabel={`Section ${s.id}, ${s.title}. ${passed} of ${topics.length} topics passed. ${Math.round(s.weight * 100)} percent of the exam.`}
              accessibilityState={{ expanded: isOpen }}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, padding: space.md }}
            >
              <SectionDot id={s.id} />
              <View style={{ flex: 1, gap: 6 }}>
                <Txt variant="headline">{s.title}</Txt>
                <ProgressBar value={passed / topics.length} height={5} color={color} label={`${s.title} topics passed`} />
                <Txt variant="footnote" tone="secondary">
                  {passed} of {topics.length} topics passed, {Math.round(s.weight * 100)}% of the exam
                </Txt>
              </View>
              <Icon name={isOpen ? 'chevronUp' : 'chevronDown'} size={20} color={colors.textSecondary} />
            </Pressy>
            {isOpen && (
              <Animated.View entering={FadeIn.duration(180)}>
                {topics.map((t) => {
                  const score = quick[t.id];
                  const done = (score ?? 0) >= PASS;
                  return (
                    <Pressy
                      key={t.id}
                      onPress={() => router.push({ pathname: '/topic/[id]', params: { id: t.id } })}
                      pressScale={0.99}
                      hitSlop={0}
                      accessibilityLabel={`${t.title}. ${score === undefined ? 'Not started' : `Best ${Math.round(score * 100)} percent`}`}
                      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, paddingHorizontal: space.md, minHeight: 50, borderTopWidth: 1, borderTopColor: colors.border }}
                    >
                      <View style={{ width: 34, alignItems: 'center' }}>
                        <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: done ? 0 : 2.5, borderColor: color, backgroundColor: done ? color : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                          {done && <Icon name="check" solid size={13} color={inkOn(color)} />}
                        </View>
                      </View>
                      <Txt variant="callout" weight="600" style={{ flex: 1 }}>
                        {t.title}
                      </Txt>
                      {score !== undefined && (
                        <Txt variant="subhead" weight="700" tone={done ? 'success' : 'secondary'}>
                          {Math.round(score * 100)}%
                        </Txt>
                      )}
                      <Icon name="chevronRight" size={16} color={colors.textTertiary} />
                    </Pressy>
                  );
                })}
                <Pressy
                  onPress={() => router.push({ pathname: '/section/[id]', params: { id: String(s.id) } })}
                  pressScale={0.99}
                  accessibilityLabel={`${s.title} overview, practice exam and labs`}
                  style={{ paddingHorizontal: space.md, minHeight: 50, borderTopWidth: 1, borderTopColor: colors.border, alignItems: 'flex-start' }}
                >
                  <Txt variant="subhead" weight="700" tone="accent">
                    Section overview, practice exam and labs
                  </Txt>
                </Pressy>
              </Animated.View>
            )}
          </View>
        );
  };
  return <Columns left={SECTIONS.slice(0, 3).map(section)} right={SECTIONS.slice(3).map(section)} />;
}
