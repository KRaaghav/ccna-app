// Renders any question type and collects the user's response.

import React, { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { choiceOrder } from '../../lib/quizBuilder';
import { useKeys } from '../../hooks/useKeys';
import { shuffle } from '../../lib/random';
import { Question, TOPICS, UserResponse } from '../../lib/types';
import { layout, radius, space, topicColor, type, useTheme } from '../../theme';
import { Chip, Icon, IconButton, Pressy, Tag, Txt } from '../ui';

interface Props {
  question: Question;
  response: UserResponse | null;
  onChange: (r: UserResponse) => void;
  /** After submit: lock input and show right/wrong colors. */
  revealed: boolean;
}

export const TYPE_HINT: Record<Question['type'], string> = {
  single: 'Choose one answer',
  multi: 'Choose all that apply',
  order: 'Use the arrows to put these in order',
  match: 'Match each item on the left',
  fill: 'Type your answer',
};

/** Starting response for a question (order questions start shuffled, never already correct). */
export function initialResponse(q: Question): UserResponse | null {
  if (q.type === 'order') {
    const idx = q.options.map((_, i) => i);
    const answer = (q.answer as number[]).join();
    let start = shuffle(idx);
    while (idx.length > 1 && start.join() === answer) start = shuffle(idx);
    return start;
  }
  if (q.type === 'match') return q.options.map(() => -1);
  if (q.type === 'multi') return [];
  return null;
}

/** True once the user has given enough input to check the answer. */
export function isComplete(q: Question, r: UserResponse | null): boolean {
  if (r === null) return false;
  if (q.type === 'multi') return (r as number[]).length > 0;
  if (q.type === 'match') return (r as number[]).every((v) => v >= 0);
  if (q.type === 'fill') return String((r as string[])[0] ?? '').trim().length > 0;
  return true;
}

export function QuestionView({ question: q, response, onChange, revealed }: Props) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        <Tag label={TOPICS[q.topic].short} color={topicColor(colors, q.topic)} />
        <Tag label={q.subtopic} color={colors.textSecondary} />
        {q.source === 'ai' && <Tag label="AI-made" icon="sparkles" color={colors.ai} />}
      </View>
      {q.exhibit ? (
        <ScrollView horizontal style={{ backgroundColor: colors.terminalBg, borderRadius: radius.md }} contentContainerStyle={{ padding: space.sm }} accessibilityLabel={`Exhibit: ${q.exhibit}`}>
          <Txt variant="mono" color={colors.terminalText} selectable style={{ fontSize: 13, lineHeight: 18 }} maxFontSizeMultiplier={1.4}>
            {q.exhibit}
          </Txt>
        </ScrollView>
      ) : null}
      <Txt variant="title3" weight="700" accessibilityRole="header" style={{ fontSize: 21, lineHeight: 28 }}>
        {q.question}
      </Txt>
      <Txt variant="footnote" tone="secondary">
        {TYPE_HINT[q.type]}
      </Txt>
      {(q.type === 'single' || q.type === 'multi') && <Choices key={q.id} q={q} response={response} onChange={onChange} revealed={revealed} />}
      {q.type === 'order' && <OrderList q={q} response={response as number[]} onChange={onChange} revealed={revealed} />}
      {q.type === 'match' && <MatchList q={q} response={response as number[]} onChange={onChange} revealed={revealed} />}
      {q.type === 'fill' && (
        <TextInput
          value={String((response as string[] | null)?.[0] ?? '')}
          onChangeText={(t) => onChange([t])}
          editable={!revealed}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          placeholder="Your answer"
          placeholderTextColor={colors.textTertiary}
          accessibilityLabel="Your answer"
          returnKeyType="done"
          style={[
            type.mono,
            {
              fontSize: 18,
              backgroundColor: colors.surface,
              borderColor: revealed ? colors.border : colors.accent,
              borderWidth: 2,
              borderRadius: radius.md,
              padding: space.md,
              color: colors.text,
              minHeight: 52,
            },
          ]}
        />
      )}
    </View>
  );
}

function Choices({ q, response, onChange, revealed }: Omit<Props, 'question'> & { q: Question }) {
  const { colors } = useTheme();
  const multi = q.type === 'multi';
  // Mixed once per question, so the right answer isn't always in the same place.
  const [order] = useState(() => choiceOrder(q));
  const selected = new Set(multi ? ((response as number[]) ?? []) : response === null ? [] : [response as number]);
  const correct = new Set(multi ? (q.answer as number[]) : [q.answer as number]);
  const choose = (i: number) => {
    if (revealed) return;
    if (!multi) return onChange(i);
    const next = new Set(selected);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    onChange([...next].sort());
  };
  // 1 to 6, or A to F, on a keyboard.
  useKeys(Object.fromEntries(order.flatMap((i, place) => [[String(place + 1), () => choose(i)], [String.fromCharCode(97 + place), () => choose(i)]])));
  return (
    <View style={{ gap: space.xs }}>
      {order.map((i, place) => {
        const opt = q.options[i];
        const isSel = selected.has(i);
        const isRight = correct.has(i);
        let border = isSel ? colors.accent : colors.border;
        let bg = isSel ? colors.accentSoft : colors.surface;
        let badgeBg = isSel ? colors.accent : colors.surfaceMuted;
        let badgeFg = isSel ? colors.onAccent : colors.textSecondary;
        let state = '';
        if (revealed && isRight) {
          border = colors.success;
          bg = colors.successSoft;
          badgeBg = colors.success;
          badgeFg = colors.onAccent;
          state = ', correct answer';
        } else if (revealed && isSel) {
          border = colors.danger;
          bg = colors.dangerSoft;
          badgeBg = colors.danger;
          badgeFg = colors.onAccent;
          state = ', your answer, incorrect';
        }
        return (
          <Pressy
            key={i}
            disabled={revealed}
            pressScale={0.985}
            sink={3}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: isSel, disabled: revealed }}
            accessibilityLabel={`${String.fromCharCode(65 + place)}. ${opt}${state}`}
            onPress={() => choose(i)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              padding: space.sm + 2,
              borderRadius: radius.md + 2,
              borderWidth: 2,
              borderBottomWidth: 5,
              borderColor: border,
              backgroundColor: bg,
              minHeight: 56,
              justifyContent: 'flex-start',
            }}
          >
            <View
              style={{
                width: 30,
                height: 30,
                borderRadius: multi ? 8 : 15,
                backgroundColor: badgeBg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {revealed && (isRight || isSel) ? (
                <Icon name={isRight ? 'check' : 'close'} size={18} color={badgeFg} />
              ) : (
                <Txt variant="subhead" weight="700" color={badgeFg} maxFontSizeMultiplier={1.4}>
                  {String.fromCharCode(65 + place)}
                </Txt>
              )}
            </View>
            <Txt variant="body" style={{ flex: 1 }}>
              {opt}
            </Txt>
          </Pressy>
        );
      })}
    </View>
  );
}

/**
 * Ordering uses up/down buttons instead of drag-and-drop: it works with screen
 * readers and large text. Items glide to their new spot (layout animation).
 */
function OrderList({ q, response, onChange, revealed }: { q: Question; response: number[]; onChange: (r: number[]) => void; revealed: boolean }) {
  const { colors } = useTheme();
  const answer = q.answer as number[];
  const move = (from: number, to: number) => {
    if (to < 0 || to >= response.length) return;
    const next = response.slice();
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
  };
  return (
    <View style={{ gap: space.xs }}>
      {response.map((optIdx, pos) => {
        const right = revealed && answer[pos] === optIdx;
        const wrong = revealed && !right;
        return (
          <Animated.View
            key={optIdx}
            layout={layout}
            accessible={revealed}
            accessibilityLabel={revealed ? `${pos + 1}. ${q.options[optIdx]}, ${right ? 'correct position' : 'wrong position'}` : undefined}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.xs,
              paddingLeft: space.sm,
              paddingRight: space.xxs,
              borderRadius: radius.md,
              borderWidth: 2,
              borderColor: right ? colors.success : wrong ? colors.danger : colors.border,
              backgroundColor: right ? colors.successSoft : wrong ? colors.dangerSoft : colors.surface,
              minHeight: 56,
            }}
          >
            <Txt variant="headline" tone="secondary" style={{ width: 22 }}>
              {pos + 1}
            </Txt>
            <Txt variant="body" style={{ flex: 1, paddingVertical: space.xs }}>
              {q.options[optIdx]}
            </Txt>
            {!revealed && (
              <>
                <IconButton icon="chevronUp" label={`Move ${q.options[optIdx]} up`} onPress={() => move(pos, pos - 1)} color={pos === 0 ? colors.textTertiary : colors.accent} />
                <IconButton
                  icon="chevronDown"
                  label={`Move ${q.options[optIdx]} down`}
                  onPress={() => move(pos, pos + 1)}
                  color={pos === response.length - 1 ? colors.textTertiary : colors.accent}
                />
              </>
            )}
          </Animated.View>
        );
      })}
    </View>
  );
}

function MatchList({ q, response, onChange, revealed }: { q: Question; response: number[]; onChange: (r: number[]) => void; revealed: boolean }) {
  const { colors } = useTheme();
  const targets = q.matchTargets ?? [];
  const answer = q.answer as number[];
  return (
    <View style={{ gap: space.sm }}>
      {q.options.map((opt, i) => {
        const right = revealed && response[i] === answer[i];
        return (
          <View
            key={i}
            style={{
              gap: space.xs,
              padding: space.sm,
              borderRadius: radius.md,
              borderWidth: 2,
              borderColor: !revealed ? colors.border : right ? colors.success : colors.danger,
              backgroundColor: !revealed ? colors.surface : right ? colors.successSoft : colors.dangerSoft,
            }}
          >
            <Txt variant="headline">{opt}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
              {targets.map((t, ti) => (
                <Chip
                  key={ti}
                  label={t}
                  selected={response[i] === ti}
                  onPress={
                    revealed
                      ? undefined
                      : () => {
                          const next = response.slice();
                          next[i] = ti;
                          onChange(next);
                        }
                  }
                />
              ))}
            </View>
            {revealed && !right && (
              <Txt variant="footnote" tone="success" weight="600">
                Correct: {targets[answer[i]]}
              </Txt>
            )}
          </View>
        );
      })}
    </View>
  );
}
