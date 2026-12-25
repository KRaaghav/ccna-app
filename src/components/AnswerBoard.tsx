// Every question from a finished quiz as a board of tiles. Tap one to see what
// you picked, the right answer and why.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { TOPICS_MAP } from '../data/blueprint';
import { toggleBookmark } from '../lib/db';
import { formatAnswer } from '../lib/scoring';
import { Question, UserResponse } from '../lib/types';
import { inkOn, radius, space, useTheme } from '../theme';
import { describeResponse } from './quiz/AnswerFeedback';
import { showsParts, WrongHelp } from './quiz/WrongHelp';
import { Button, Icon, IconButton, Pressy, Txt } from './ui';

export interface BoardItem {
  /** Position in the quiz, from 1. */
  n: number;
  question: Question;
  /** undefined for old results, which didn't save what you picked. */
  response: UserResponse | null | undefined;
  correct: boolean;
}

export function AnswerBoard({ items, bookmarks: initial, onScrollTo }: { items: BoardItem[]; bookmarks: string[]; /** Scrolls the page to `y`, so a tapped tile shows its answer. */ onScrollTo: (y: number) => void }) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const [bookmarks, setBookmarks] = useState(() => new Set(initial));
  const [at, setAt] = useState(() => Math.max(0, items.findIndex((x) => !x.correct)));
  const [width, setWidth] = useState(0);
  const top = useRef(0);
  const answer = useRef(0);
  const item = items[at];
  if (!item) return null;
  const q = item.question;
  const cols = items.length > 30 ? 10 : 7;
  const gap = 5;
  const size = Math.floor((width - gap * (cols - 1)) / cols);
  const nextMissed = items.findIndex((x, i) => i > at && !x.correct);
  const topic = TOPICS_MAP.find((t) => t.section === q.topic && t.title === q.subtopic);
  const saved = bookmarks.has(q.id);
  const go = (i: number) => {
    setAt(i);
    // After the new answer is on screen: a scroll started mid-update gets dropped.
    setTimeout(() => onScrollTo(Math.max(0, top.current + answer.current - 60)), 60);
  };
  const toggle = async () => {
    const on = await toggleBookmark(db, q.id);
    setBookmarks((prev) => {
      const n = new Set(prev);
      if (on) n.add(q.id);
      else n.delete(q.id);
      return n;
    });
  };
  return (
    <View onLayout={(e) => (top.current = e.nativeEvent.layout.y)} style={{ gap: space.md }}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {width > 0 &&
          items.map((x, i) => {
            const bg = x.correct ? colors.success : colors.danger;
            const on = i === at;
            return (
              <Pressy
                key={x.question.id}
                onPress={() => go(i)}
                hitSlop={2}
                accessibilityLabel={`Question ${x.n}, ${x.correct ? 'right' : 'missed'}`}
                accessibilityState={{ selected: on }}
                style={{ width: size, height: Math.max(32, size * 0.82), borderRadius: 8, borderWidth: on ? 4 : 0, borderColor: colors.text, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}
              >
                <Txt variant={cols === 10 ? 'caption' : 'subhead'} weight="800" color={inkOn(bg)} maxFontSizeMultiplier={1.1} style={{ fontVariant: ['tabular-nums'] }}>
                  {x.n}
                </Txt>
              </Pressy>
            );
          })}
      </View>

      <View onLayout={(e) => (answer.current = e.nativeEvent.layout.y)}>
      <Animated.View key={q.id} entering={FadeIn.duration(180)} style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt variant="footnote" weight="700" tone={item.correct ? 'success' : 'danger'}>
              Question {item.n}, {item.correct ? 'right' : 'missed'}
            </Txt>
            <Txt variant="headline">{q.question}</Txt>
          </View>
          <IconButton icon="bookmark" solid={saved} color={colors.accent} label={saved ? 'Remove bookmark' : 'Bookmark this question'} onPress={toggle} />
        </View>
        {q.exhibit ? (
          <ScrollView horizontal style={{ backgroundColor: colors.terminalBg, borderRadius: radius.md, flexGrow: 0 }} contentContainerStyle={{ padding: space.sm }}>
            <Txt variant="mono" color={colors.terminalText} style={{ fontSize: 13, lineHeight: 18 }}>
              {q.exhibit}
            </Txt>
          </ScrollView>
        ) : null}
        {!item.correct && item.response !== undefined && !showsParts(q, item.response) && <Line ok={false} label={item.response === null ? 'You ran out of time' : 'Your answer'} text={item.response === null ? 'No answer' : describeResponse(q, item.response)} />}
        <Line ok label={item.correct ? 'You got it' : 'Right answer'} text={formatAnswer(q)} />
        <Txt variant="callout">{q.explanation}</Txt>
        {!item.correct && <WrongHelp question={q} response={item.response} />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {nextMissed >= 0 && <Button size="md" full={false} title="Next missed" iconRight="arrowRight" onPress={() => go(nextMissed)} />}
          {topic && <Button size="md" full={false} kind="secondary" icon="book" title="Key points" onPress={() => router.push({ pathname: '/topic/[id]', params: { id: topic.id } })} />}
        </View>
      </Animated.View>
      </View>
    </View>
  );
}

function Line({ ok, label, text }: { ok: boolean; label: string; text: string }) {
  const { colors } = useTheme();
  const tint = ok ? colors.success : colors.danger;
  return (
    <View accessible style={{ flexDirection: 'row', gap: space.sm, borderRadius: radius.md, padding: space.sm, backgroundColor: ok ? colors.successSoft : colors.dangerSoft }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: tint }}>
        <Icon name={ok ? 'check' : 'close'} solid size={16} color={inkOn(tint)} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="footnote" tone="secondary">
          {label}
        </Txt>
        <Txt variant="headline">{text}</Txt>
      </View>
    </View>
  );
}
