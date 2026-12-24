// The one thing to do right now in a lab, with help folded underneath.

import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import type { GuideStep } from '../data/labGuides';
import { meaning } from '../lib/labHelp';
import { radius, space, useTheme } from '../theme';
import { Button, Icon, Pressy, Txt } from './ui';

/** Commands you can tap to run in the terminal. */
export function CommandList({ commands, typed, onPick }: { commands: string[]; /** Already typed during this step. */ typed: string[]; onPick: (c: string) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {commands.map((c, i) => {
        const done = typed.includes(c.toLowerCase());
        return (
          <Pressy
            key={`${c}${i}`}
            onPress={() => onPick(c)}
            pressScale={0.985}
            hitSlop={0}
            accessibilityLabel={`${c}. ${meaning(c) ?? ''}. ${done ? 'Typed. ' : ''}Tap to run it`}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, paddingHorizontal: space.sm, paddingVertical: 8, borderRadius: radius.sm, backgroundColor: colors.terminalBg }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="mono" color={colors.terminalText}>
                {c}
              </Txt>
              <Txt variant="footnote" color="#C9D3DF">
                {meaning(c)}
              </Txt>
            </View>
            <Icon name={done ? 'checkCircle' : 'play'} solid size={20} color={done ? '#4FE09B' : '#8FA0B5'} />
          </Pressy>
        );
      })}
    </View>
  );
}

export function StepCard({
  n,
  total,
  text,
  guide,
  device,
  typed,
  before,
  startOpen,
  onDevice,
  onPick,
}: {
  n: number;
  total: number;
  text: string;
  guide: GuideStep;
  /** The device you're connected to. */
  device: string;
  typed: string[];
  /** Commands needed first to reach configuration mode. */
  before: string[];
  startOpen: boolean;
  onDevice: (d: string) => void;
  onPick: (c: string) => void;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(startOpen);
  const here = guide.on.find((o) => o.device === device);
  const others = guide.on.filter((o) => o.device !== device).map((o) => o.device);
  return (
    <Animated.View entering={FadeInDown.duration(240)} style={{ paddingVertical: space.sm, gap: space.sm }}>
      <View style={{ gap: 4 }}>
        <Txt variant="subhead" weight="700" color={colors.plateMuted}>
          Step {n} of {total}
        </Txt>
        <Txt variant="title3" color={colors.plateInk} accessibilityRole="header" accessibilityLiveRegion="polite">
          {text}
        </Txt>
        <Txt variant="callout" color={colors.plateInk}>
          {guide.why}
        </Txt>
      </View>
      {!here ? (
        <Button size="md" title={`Go to ${others[0]}`} icon="swap" onPress={() => onDevice(others[0])} />
      ) : open ? (
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: space.xs }}>
          <Txt variant="subhead" weight="700" color={colors.plateInk}>
            Type these on {device}, or tap to run them in order:
          </Txt>
          <CommandList commands={[...before, ...here.commands]} typed={typed} onPick={onPick} />
          {others.length > 0 && <Button size="md" kind="secondary" title={`Then do it on ${others[0]}`} icon="swap" onPress={() => onDevice(others[0])} />}
        </Animated.View>
      ) : (
        <Button size="md" kind="secondary" title="Show me how" icon="bulb" onPress={() => setOpen(true)} />
      )}
    </Animated.View>
  );
}
