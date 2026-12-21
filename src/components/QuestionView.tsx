// Renders any question type and collects the user's response.

import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { shuffle } from '../lib/random';
import { Question, TOPICS, UserResponse } from '../lib/types';
import { radius, space } from '../lib/theme';
import { Chip, Row, Tag, Txt } from './legacy';

interface Props {
  question: Question;
  response: UserResponse | null;
  onChange: (r: UserResponse) => void;
  /** After submit: lock input and show right/wrong colors. */
  revealed: boolean;
}

export const TYPE_HINT: Record<Question['type'], string> = {
  single: 'Choose one',
  multi: 'Choose all that apply',
  order: 'Use the arrows to put these in order',
  match: 'Match each item on the left',
  fill: 'Type your answer',
};

/** The starting response for a question (order questions start shuffled). */
export function initialResponse(q: Question): UserResponse | null {
  if (q.type === 'order') {
    const idx = q.options.map((_, i) => i);
    const answer = (q.answer as number[]).join();
    // Shuffle, but never hand out the list already in the right order.
    let start = shuffle(idx);
    while (idx.length > 1 && start.join() === answer) start = shuffle(idx);
    return start;
  }
  if (q.type === 'match') return q.options.map(() => -1);
  if (q.type === 'multi') return [];
  return null;
}

/** True once the user has given enough input to submit. */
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
      <Row style={{ flexWrap: 'wrap' }}>
        <Tag label={TOPICS[q.topic].short} color={colors.accent} />
        <Tag label={q.subtopic} color={colors.textMuted} />
        {q.source === 'ai' && <Tag label="✨ AI-made" color={colors.ai} />}
      </Row>
      <Txt variant="heading" style={{ lineHeight: 26 }} accessibilityRole="header">
        {q.question}
      </Txt>
      <Txt variant="caption" muted>
        {TYPE_HINT[q.type]}
      </Txt>
      {(q.type === 'single' || q.type === 'multi') && (
        <ChoiceList q={q} response={response} onChange={onChange} revealed={revealed} />
      )}
      {q.type === 'order' && <OrderList q={q} response={response as number[]} onChange={onChange} revealed={revealed} />}
      {q.type === 'match' && <MatchList q={q} response={response as number[]} onChange={onChange} revealed={revealed} />}
      {q.type === 'fill' && (
        <TextInput
          value={String((response as string[] | null)?.[0] ?? '')}
          onChangeText={(t) => onChange([t])}
          editable={!revealed}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Your answer"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Answer"
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.md,
            padding: space.lg,
            fontSize: 18,
            color: colors.text,
            fontFamily: 'Menlo',
          }}
        />
      )}
    </View>
  );
}

function ChoiceList({ q, response, onChange, revealed }: Omit<Props, 'question'> & { q: Question }) {
  const { colors } = useTheme();
  const multi = q.type === 'multi';
  const selected = new Set(multi ? ((response as number[]) ?? []) : response === null ? [] : [response as number]);
  const correct = new Set(multi ? (q.answer as number[]) : [q.answer as number]);
  return (
    <View style={{ gap: space.sm }}>
      {q.options.map((opt, i) => {
        const isSel = selected.has(i);
        const isRight = correct.has(i);
        let border = isSel ? colors.accent : colors.border;
        let bg = isSel ? colors.accentSoft : colors.card;
        let icon: React.ComponentProps<typeof Ionicons>['name'] | null = null;
        if (revealed && isRight) {
          border = colors.success;
          bg = colors.successSoft;
          icon = 'checkmark-circle';
        } else if (revealed && isSel) {
          border = colors.danger;
          bg = colors.dangerSoft;
          icon = 'close-circle';
        }
        return (
          <Pressable
            key={i}
            disabled={revealed}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: isSel, disabled: revealed }}
            accessibilityLabel={`${opt}${revealed && isRight ? ', correct answer' : ''}`}
            onPress={() => {
              if (multi) {
                const next = new Set(selected);
                if (next.has(i)) next.delete(i);
                else next.add(i);
                onChange([...next].sort());
              } else onChange(i);
            }}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              padding: space.lg,
              borderRadius: radius.md,
              borderWidth: 2,
              borderColor: border,
              backgroundColor: bg,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: multi ? 7 : 13,
                borderWidth: 2,
                borderColor: isSel ? colors.accent : colors.border,
                backgroundColor: isSel ? colors.accent : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt variant="caption" color={isSel ? colors.onAccent : colors.textMuted} style={{ fontWeight: '700' }}>
                {String.fromCharCode(65 + i)}
              </Txt>
            </View>
            <Txt style={{ flex: 1 }}>{opt}</Txt>
            {icon && <Ionicons name={icon} size={24} color={border} />}
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Ordering uses up/down buttons instead of drag-and-drop: it works with screen
 * readers and large text, and doesn't need extra gesture libraries.
 */
function OrderList({
  q,
  response,
  onChange,
  revealed,
}: { q: Question; response: number[]; onChange: (r: number[]) => void; revealed: boolean }) {
  const { colors } = useTheme();
  const answer = q.answer as number[];
  const move = (from: number, to: number) => {
    if (to < 0 || to >= response.length) return;
    const next = response.slice();
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
  };
  return (
    <View style={{ gap: space.sm }}>
      {response.map((optIdx, pos) => {
        const right = revealed && answer[pos] === optIdx;
        const wrong = revealed && !right;
        return (
          <View
            key={optIdx}
            accessible={revealed}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              padding: space.md,
              paddingLeft: space.lg,
              borderRadius: radius.md,
              borderWidth: 2,
              borderColor: right ? colors.success : wrong ? colors.danger : colors.border,
              backgroundColor: right ? colors.successSoft : wrong ? colors.dangerSoft : colors.card,
            }}
          >
            <Txt variant="label" muted>
              {pos + 1}
            </Txt>
            <Txt style={{ flex: 1 }}>{q.options[optIdx]}</Txt>
            {!revealed && (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${q.options[optIdx]} up`}
                  disabled={pos === 0}
                  onPress={() => move(pos, pos - 1)}
                  hitSlop={8}
                  style={{ padding: 6, opacity: pos === 0 ? 0.3 : 1 }}
                >
                  <Ionicons name="chevron-up" size={24} color={colors.accent} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${q.options[optIdx]} down`}
                  disabled={pos === response.length - 1}
                  onPress={() => move(pos, pos + 1)}
                  hitSlop={8}
                  style={{ padding: 6, opacity: pos === response.length - 1 ? 0.3 : 1 }}
                >
                  <Ionicons name="chevron-down" size={24} color={colors.accent} />
                </Pressable>
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}

function MatchList({
  q,
  response,
  onChange,
  revealed,
}: { q: Question; response: number[]; onChange: (r: number[]) => void; revealed: boolean }) {
  const { colors } = useTheme();
  const targets = q.matchTargets ?? [];
  const answer = q.answer as number[];
  return (
    <View style={{ gap: space.md }}>
      {q.options.map((opt, i) => {
        const right = revealed && response[i] === answer[i];
        return (
          <View
            key={i}
            style={{
              gap: space.sm,
              padding: space.md,
              borderRadius: radius.md,
              borderWidth: 2,
              borderColor: !revealed ? colors.border : right ? colors.success : colors.danger,
              backgroundColor: !revealed ? colors.card : right ? colors.successSoft : colors.dangerSoft,
            }}
          >
            <Txt variant="label">{opt} →</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {targets.map((t, ti) => (
                <Chip
                  key={ti}
                  label={t}
                  selected={response[i] === ti}
                  color={revealed && answer[i] === ti ? colors.success : undefined}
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
              <Txt variant="caption" color={colors.success}>
                Correct: {targets[answer[i]]}
              </Txt>
            )}
          </View>
        );
      })}
    </View>
  );
}
