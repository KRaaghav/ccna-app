// Pick a mock exam: a level, then a letter. The four letters are platforms on
// the departure board, each showing your best score.

import { router } from 'expo-router';
import React, { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { showAlert } from '../lib/alert';
import { examRef, Form, FORMS, Level, LEVEL_IDS, LEVELS } from '../lib/mockExam';
import { EXAM } from '../lib/quizSession';
import { PASS_PERCENT } from '../lib/scoring';
import { inkOn, radius, shade, space, useTheme } from '../theme';
import { HowItWorks } from './HowItWorks';
import { Icon, Pressy, Txt } from './ui';

export function MockExams({ best, paused, last }: { best: Record<string, number>; paused: boolean; /** The level taken most recently, so its scores show first. */ last?: Level }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [picked, setLevel] = useState<Level | null>(null);
  const level = picked ?? last ?? 'like';
  const pct = (f: Form, l: Level) => (best[examRef(f, l)] === undefined ? null : Math.round(best[examRef(f, l)] * 100));
  const open = (form: Form) =>
    showAlert(
      form === 'mix' ? 'Start a random mock exam?' : `Start mock exam ${form}?`,
      `${LEVELS[level].title}. ${paused ? 'This replaces your paused exam. ' : ''}You’ll have ${EXAM.seconds / 60} minutes for ${EXAM.count} questions. Like the real exam, you can’t go back. If you close Uplink, your place is saved.`,
      [
        { text: 'Not now', style: 'cancel' },
        { text: 'Start', onPress: () => router.push({ pathname: '/quiz', params: { mode: 'exam', ref: examRef(form, level) } }) },
      ],
    );
  return (
    <View style={{ gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: colors.hero }}>
      <Txt variant="callout" color={colors.onHero}>
        {EXAM.count} questions in {EXAM.seconds / 60} minutes, split across the six sections like the real CCNA. You see the answers at the end.
      </Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel="How hard" style={{ gap: space.xs }}>
        {LEVEL_IDS.map((l, i) => {
          const on = l === level;
          return (
            <Pressy
              key={l}
              onPress={() => setLevel(l)}
              pressScale={0.99}
              accessibilityRole="radio"
              accessibilityState={{ selected: on, checked: on }}
              accessibilityLabel={`${LEVELS[l].title}. ${LEVELS[l].body}`}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, padding: space.sm, minHeight: 52, borderRadius: radius.md, borderWidth: 2, borderColor: on ? colors.cta : 'rgba(255,255,255,0.28)' }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, width: 28 }}>
                {[0, 1, 2].map((b) => (
                  <View key={b} style={{ width: 7, height: 9 + b * 7, borderRadius: 2, backgroundColor: b <= i ? colors.cta : 'rgba(255,255,255,0.28)' }} />
                ))}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="headline" color={colors.onHero}>
                  {LEVELS[l].title}
                </Txt>
                {on && (
                  <Txt variant="footnote" color={colors.onHero}>
                    {LEVELS[l].body}
                  </Txt>
                )}
              </View>
            </Pressy>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {FORMS.map((f, i) => {
          const p = pct(f, level);
          const color = colors.topics[i];
          const ink = inkOn(color);
          return (
            <Pressy
              key={f}
              onPress={() => open(f)}
              pressScale={0.98}
              sink={3}
              accessibilityLabel={`Mock exam ${f}, ${LEVELS[level].title}. ${p === null ? 'Not taken yet' : `Best score ${p}%`}`}
              style={{ flexBasis: width > 700 ? '22%' : '46%', flexGrow: 1, minHeight: 104, justifyContent: 'space-between', alignItems: 'flex-start', padding: space.md, borderRadius: radius.md, backgroundColor: color, borderBottomWidth: 5, borderBottomColor: shade(color) }}
            >
              <View style={{ flexDirection: 'row', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                <Txt variant="largeTitle" color={ink} maxFontSizeMultiplier={1.2} style={{ fontSize: 40, lineHeight: 46 }}>
                  {f}
                </Txt>
                <Icon name={p !== null && p >= PASS_PERCENT ? 'checkCircle' : 'play'} solid size={26} color={ink} />
              </View>
              <Txt variant="subhead" weight="700" color={ink}>
                {p === null ? 'Not taken yet' : `Best ${p}%`}
              </Txt>
            </Pressy>
          );
        })}
      </View>
      <Pressy
        onPress={() => open('mix')}
        accessibilityLabel="Random mock exam"
        style={{ flexDirection: 'row', gap: space.xs, minHeight: 48, borderRadius: radius.md, borderWidth: 2, borderColor: colors.onHero, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="swap" size={20} color={colors.onHero} />
        <Txt variant="headline" color={colors.onHero}>
          Random mix
        </Txt>
      </Pressy>
      <HowItWorks
        title="A, B, C or D?"
        ink={colors.onHero}
        points={[
          'Each letter is its own set of 100 questions. At one level, two letters have few questions in common.',
          'A letter keeps the same questions, so you can take it again later and see if you improved.',
          'Use one letter to find weak spots, study them, then check yourself with the next letter.',
          'Random mix is different every time, for when you’ve done all four.',
        ]}
      />
    </View>
  );
}
