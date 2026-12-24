// Every topic at once: one row per exam section, one bar per topic. Taller
// means stronger, and an empty outline means not started. Tap a bar to see which it is.

import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SECTIONS, topicById, topicsForSection } from '../data/blueprint';
import { useHaptics } from '../hooks/useHaptics';
import { topicsToStudy, TopicStrength } from '../lib/review';
import { inkOn, radius, space, topicColor, useTheme } from '../theme';
import { Button, Pressy, Txt } from './ui';

const HEIGHT = 46;

export function StrengthMap({ strengths }: { strengths: TopicStrength[] }) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  // Starts on the topic that would help your score most.
  const [picked, setPicked] = useState(() => topicsToStudy(strengths)[0]);
  const byId = new Map(strengths.map((s) => [s.id, s]));
  const topic = topicById(picked);
  const s = byId.get(picked);
  const started = strengths.filter((x) => x.strength !== null).length;
  return (
    <View style={{ gap: space.md }}>
      <Txt variant="footnote" tone="secondary" style={{ marginTop: -space.xs }}>
        {started} of {strengths.length} topics started. Taller is stronger, from your last 10 answers on each.
      </Txt>
      <View style={{ gap: space.sm }}>
        {SECTIONS.map((sec) => {
          const color = topicColor(colors, sec.id);
          return (
            <View key={sec.id} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm }}>
              <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: color }}>
                <Txt variant="subhead" weight="800" color={inkOn(color)} maxFontSizeMultiplier={1.1}>
                  {sec.id}
                </Txt>
              </View>
              <View style={{ flex: 1, flexDirection: 'row', gap: 5 }}>
                {topicsForSection(sec.id).map((t) => {
                  const v = byId.get(t.id)?.strength ?? null;
                  const on = t.id === picked;
                  return (
                    <Pressy
                      key={t.id}
                      onPress={() => {
                        haptics.select();
                        setPicked(t.id);
                      }}
                      haptic="none"
                      hitSlop={2}
                      accessibilityLabel={`${t.title}, ${v === null ? 'not started' : `${Math.round(v * 100)} percent`}`}
                      accessibilityState={{ selected: on }}
                      style={{ flex: 1, height: HEIGHT, justifyContent: 'flex-end', borderRadius: 7, borderWidth: on ? 3 : 2, borderColor: on ? colors.text : colors.border, backgroundColor: v === null ? 'transparent' : colors.surfaceMuted, overflow: 'hidden' }}
                    >
                      {v !== null && <View style={{ alignSelf: 'stretch', height: `${Math.max(12, v * 100)}%`, backgroundColor: color }} />}
                    </Pressy>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
      {topic && (
        <Animated.View key={picked} entering={FadeIn.duration(160)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="headline">{topic.title}</Txt>
            <Txt variant="subhead" tone="secondary">
              {s?.strength == null ? 'Not started' : `${Math.round(s.strength * 100)}% strong, ${s.answered} answer${s.answered === 1 ? '' : 's'}`}
            </Txt>
          </View>
          <Button size="md" full={false} title="Open" onPress={() => router.push({ pathname: '/topic/[id]', params: { id: picked } })} />
        </Animated.View>
      )}
    </View>
  );
}
