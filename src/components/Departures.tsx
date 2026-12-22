// The Study tab's departures board: one row per section, with its next stop.

import React from 'react';
import { View } from 'react-native';
import Animated, { FlipInXUp } from 'react-native-reanimated';
import { inkOn, radius, space, topicColor, useTheme } from '../theme';
import { Pressy, Txt } from './ui';

const BOARD = '#10151C';
const AMBER = '#FFCC1F';
const DIM = '#A9B4C6';

/** The full name doesn't fit a board on small phones. */
const SHORT: Record<number, string> = { 6: 'Automation' };

export interface Departure {
  id: number;
  title: string;
  /** Next topic without a passing quick check; undefined when the line is finished. */
  next?: string;
  passed: number;
  stops: number;
  weight: number;
  mastery: number;
}

export function Departures({ rows, onOpen }: { rows: Departure[]; onOpen: (id: number) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: BOARD, borderRadius: radius.md, borderWidth: 4, borderColor: '#2A3442', overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', paddingHorizontal: space.sm, paddingVertical: space.xs, backgroundColor: '#1B232E' }}>
        <Txt variant="footnote" weight="700" color={DIM} style={{ flex: 1 }}>
          Line and next stop
        </Txt>
        <Txt variant="footnote" weight="700" color={DIM}>
          Mastery
        </Txt>
      </View>
      {rows.map((r, i) => {
        const color = topicColor(colors, r.id);
        return (
          <Pressy
            key={r.id}
            onPress={() => onOpen(r.id)}
            haptic="light"
            pressScale={0.98}
            hitSlop={0}
            accessibilityLabel={`Section ${r.id}, ${r.title}, ${r.weight} percent of the exam. ${r.next ? `Next stop ${r.next}.` : 'Every stop passed.'} ${r.passed} of ${r.stops} stops passed. ${r.mastery} percent mastery.`}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, paddingHorizontal: space.sm, paddingVertical: space.sm, borderTopWidth: i ? 2 : 0, borderTopColor: '#1F2833' }}
          >
            <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
              <Txt variant="title3" color={inkOn(color)} maxFontSizeMultiplier={1.1}>
                {r.id}
              </Txt>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Txt variant="headline" color="#FFFFFF">
                {SHORT[r.id] ?? r.title}
              </Txt>
              {/* Rows turn over one after another, like a split-flap board. */}
              <Animated.View entering={FlipInXUp.delay(150 + i * 90).duration(320)}>
                <Txt variant="subhead" weight="700" color={AMBER} numberOfLines={1}>
                  {r.next ?? 'End of the line'}
                </Txt>
              </Animated.View>
              <View style={{ flexDirection: 'row', gap: 3, marginTop: 3 }}>
                {Array.from({ length: r.stops }, (_, n) => (
                  <View key={n} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: n < r.passed ? color : '#333E4D' }} />
                ))}
              </View>
            </View>
            <View style={{ alignItems: 'flex-end', minWidth: 58 }}>
              <Txt variant="title2" color="#FFFFFF" maxFontSizeMultiplier={1.2} style={{ fontVariant: ['tabular-nums'] }}>
                {r.mastery}%
              </Txt>
              <Txt variant="caption" color={DIM} maxFontSizeMultiplier={1.2}>
                {r.weight}% of exam
              </Txt>
            </View>
          </Pressy>
        );
      })}
    </View>
  );
}
