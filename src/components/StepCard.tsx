// The one thing to do right now in a lab, with the exact commands folded underneath.

import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import type { GuideStep } from '../data/labGuides';
import { meaning, tickOff } from '../lib/labHelp';
import { radius, space, useTheme } from '../theme';
import { Button, Icon, Pressy, Txt } from './ui';

/** Commands with a Run button each. */
export function CommandList({
  commands,
  done,
  inOrder,
  onPick,
}: {
  commands: string[];
  /** Which ones have been run, in the same order as `commands`. */
  done: boolean[];
  /** Point at the next one to run. */
  inOrder?: boolean;
  onPick: (c: string) => void;
}) {
  const { colors } = useTheme();
  const next = inOrder ? done.indexOf(false) : -1;
  return (
    <View style={{ gap: 6 }}>
      {commands.map((c, i) => (
        <Pressy
          key={`${c}${i}`}
          onPress={() => onPick(c)}
          pressScale={0.985}
          hitSlop={0}
          accessibilityLabel={`${done[i] ? 'Done. Run again' : 'Run'}: ${c}. ${meaning(c) ?? ''}`}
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
          {done[i] ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="checkCircle" solid size={18} color="#4FE09B" />
              <Txt variant="subhead" weight="700" color="#4FE09B">
                Done
              </Txt>
            </View>
          ) : (
            <View style={{ paddingHorizontal: space.sm, paddingVertical: 6, borderRadius: radius.sm, borderWidth: 1, borderColor: i === next ? colors.cta : '#5B6780', backgroundColor: i === next ? colors.cta : 'transparent' }}>
              <Txt variant="subhead" weight="700" color={i === next ? colors.onCta : '#FFFFFF'}>
                Run
              </Txt>
            </View>
          )}
        </Pressy>
      ))}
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
  // The way in stays on the list once it's done, so rows don't move while you tap them.
  const [wayIn, setWayIn] = useState<Record<string, string[]>>({ [device]: before });
  const known = wayIn[device] ?? [];
  if (!(device in wayIn) || before.some((c) => !known.includes(c))) setWayIn({ ...wayIn, [device]: before });
  const here = guide.on.find((o) => o.device === device);
  const others = guide.on.filter((o) => o.device !== device).map((o) => o.device);
  const commands = here ? [...known, ...here.commands] : [];
  const done = here ? [...known.map((c) => !before.includes(c)), ...tickOff(here.commands, typed)] : [];
  return (
    <Animated.View entering={FadeInDown.duration(240)} style={{ paddingVertical: space.sm, gap: space.sm }}>
      <View style={{ gap: 4 }}>
        <Txt variant="subhead" weight="700" color={colors.plateMuted}>
          Do this now: step {n} of {total}
        </Txt>
        <Txt variant="title3" color={colors.plateInk} accessibilityRole="header" accessibilityLiveRegion="polite">
          {text}
        </Txt>
        <Txt variant="callout" color={colors.plateInk}>
          {guide.why}
        </Txt>
      </View>
      {!here ? (
        <View style={{ gap: 6 }}>
          <Txt variant="callout" color={colors.plateInk}>
            This step is done on {others[0]}. You’re typing on {device}.
          </Txt>
          <Button size="md" title={`Switch to ${others[0]}`} icon="swap" onPress={() => onDevice(others[0])} />
        </View>
      ) : open ? (
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: space.xs }}>
          <Txt variant="callout" weight="700" color={colors.plateInk}>
            Tap Run on each command, top to bottom. Or type them yourself in the command line below.
          </Txt>
          <CommandList inOrder commands={commands} done={done} onPick={onPick} />
          {others.length > 0 && (
            <View style={{ gap: 6, marginTop: 4 }}>
              <Txt variant="callout" color={colors.plateInk}>
                This step has two halves. Do the same on {others[0]} to finish it.
              </Txt>
              <Button size="md" kind={done.includes(false) ? 'secondary' : 'primary'} title={`Switch to ${others[0]}`} icon="swap" onPress={() => onDevice(others[0])} />
            </View>
          )}
        </Animated.View>
      ) : (
        <View style={{ gap: 6 }}>
          <Txt variant="callout" color={colors.plateInk}>
            Try typing it in the command line below. The step ticks itself off when it’s right.
          </Txt>
          <Button size="md" kind="secondary" title="Show the commands" icon="bulb" onPress={() => setOpen(true)} />
        </View>
      )}
    </Animated.View>
  );
}
