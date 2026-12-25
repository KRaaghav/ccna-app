// After a wrong answer: your answer gone through part by part, what your choice
// really means, and the point from the notes that covers it.

import React from 'react';
import { View } from 'react-native';
import { goThrough, keyFact } from '../../lib/answerHelp';
import { Question, UserResponse } from '../../lib/types';
import { inkOn, radius, space, useTheme } from '../../theme';
import { Icon, Txt } from '../ui';

/** One wrong pick with nothing to add is already marked elsewhere, so it isn't repeated. */
export function showsParts(q: Question, r: UserResponse | null | undefined): boolean {
  const parts = goThrough(q, r);
  return parts.length > 1 || !!parts[0]?.note || (q.type === 'fill' && parts.length > 0);
}

export function WrongHelp({ question: q, response }: { question: Question; response: UserResponse | null | undefined }) {
  const { colors } = useTheme();
  const parts = goThrough(q, response);
  const show = showsParts(q, response);
  const right = parts.filter((p) => p.ok).length;
  const fact = keyFact(q);
  if (!show && !fact) return null;
  return (
    <View style={{ gap: space.sm }}>
      {show && (
        <View style={{ gap: space.xs, borderRadius: radius.md, padding: space.sm, backgroundColor: colors.surfaceMuted }}>
          <Txt variant="footnote" weight="700" tone="secondary">
            {parts.length === 1 ? (q.type === 'fill' ? 'You typed' : 'You picked') : q.type === 'multi' ? 'Your picks' : `Your answer, ${right} of ${parts.length} right`}
          </Txt>
          {parts.map((p, i) => {
            const tint = p.ok ? colors.success : p.missed ? colors.textSecondary : colors.danger;
            return (
              <View key={i} accessible accessibilityLabel={`${p.ok ? 'Right' : p.missed ? 'Missed' : 'Wrong'}: ${p.text}. ${p.note ?? ''}`} style={{ flexDirection: 'row', gap: space.xs }}>
                <View style={{ width: 20, height: 20, marginTop: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: tint }}>
                  <Icon name={p.ok ? 'check' : p.missed ? 'arrowRight' : 'close'} solid size={12} color={inkOn(tint)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt variant="callout" weight="700">
                    {p.text}
                  </Txt>
                  {p.note && <Txt variant="callout">{p.note}</Txt>}
                </View>
              </View>
            );
          })}
        </View>
      )}
      {fact && (
        <View accessible style={{ flexDirection: 'row', gap: space.xs }}>
          <Icon name="bulb" solid size={22} color={colors.warning} />
          <View style={{ flex: 1 }}>
            <Txt variant="footnote" weight="700" tone="secondary">
              Worth remembering
            </Txt>
            <Txt variant="callout">{fact}</Txt>
          </View>
        </View>
      )}
    </View>
  );
}
