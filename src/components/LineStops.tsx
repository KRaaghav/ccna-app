// A vertical piece of a line: each row is a stop. Used for section topics and
// today's challenges.

import React from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { space, useTheme } from '../theme';
import { Icon, IconBadge, IconName, Pressy, ProgressBar, Txt } from './ui';

export interface Stop {
  id: string;
  title: string;
  body: string;
  icon?: IconName;
  value?: string;
  /** 0-1; shows a bar in place of the description while in progress. */
  progress?: number;
  state: 'done' | 'next' | 'todo';
  onPress: () => void;
}

export function LineStops({ stops, color }: { stops: Stop[]; color: string }) {
  const { colors } = useTheme();
  return (
    <View>
      {stops.map((s, i) => {
        const done = s.state === 'done';
        const next = s.state === 'next';
        return (
          <Pressy
            key={s.id}
            onPress={s.onPress}
            haptic="light"
            pressScale={0.98}
            accessibilityLabel={`${s.title}. ${s.body}. ${done ? 'Done' : next ? 'Next' : ''} ${s.value ?? ''}`}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, minHeight: 68 }}
          >
            <View style={{ width: 32, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
              {i > 0 && <View style={{ position: 'absolute', top: 0, height: '50%', width: 9, backgroundColor: color }} />}
              {i < stops.length - 1 && <View style={{ position: 'absolute', bottom: 0, height: '50%', width: 9, backgroundColor: color }} />}
              {done ? (
                <Animated.View entering={ZoomIn.springify()} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="check" solid size={17} color={colors.background} />
                </Animated.View>
              ) : (
                <View
                  style={{
                    width: next ? 32 : 24,
                    height: next ? 32 : 24,
                    borderRadius: 16,
                    borderWidth: next ? 5 : 4,
                    borderColor: colors.text,
                    backgroundColor: colors.background,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {next && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color }} />}
                </View>
              )}
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Txt variant="headline" tone={done ? 'secondary' : 'primary'}>
                {s.title}
              </Txt>
              {s.progress !== undefined && !done ? (
                <ProgressBar value={s.progress} height={9} color={color} label={s.title} />
              ) : (
                <Txt variant="footnote" tone="secondary" numberOfLines={2}>
                  {s.body}
                </Txt>
              )}
            </View>
            {s.value ? (
              <Txt variant="subhead" weight="700" style={{ fontVariant: ['tabular-nums'] }}>
                {s.value}
              </Txt>
            ) : null}
            {s.icon && !done && <IconBadge name={s.icon} color={color} size={36} />}
          </Pressy>
        );
      })}
    </View>
  );
}
