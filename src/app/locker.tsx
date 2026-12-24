// Pip's locker: dress Pip, paint Pip and pick where Pip hangs out. Everything
// is earned by studying, and each locked item says exactly how.

import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import type { MascotMood } from '../components/Mascot';
import { GearPreview, PipStage } from '../components/PipStage';
import { Button, Icon, Pressy, ProgressBar, Screen, Segmented, SkeletonScreen, Txt } from '../components/ui';
import { useFocusLoad } from '../hooks/useLoad';
import { useSettings } from '../hooks/useSettings';
import { getLockerStats } from '../lib/db';
import { BARE, Gear, GEAR, GearSlot, nextUnlock, outfitFrom, pipLine, SLOTS, surprise, toSaved, unlocked } from '../lib/locker';
import { GUTTER, radius, space, useTheme } from '../theme';

const ABOUT: Record<GearSlot, string> = {
  hat: 'Pip wears these all over Uplink.',
  extra: 'Something for the face or neck. It goes with any hat.',
  hand: 'Something to carry.',
  paint: 'A new color for Pip. Tap the one that’s on to go back to blue.',
  place: 'Where Pip stands, here and on Home. Tap the one that’s on to go back to the locker room.',
};
const HAPPY: MascotMood[] = ['cheer', 'happy', 'thinking'];

export default function Locker() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { settings, update } = useSettings();
  const reduce = useReducedMotion();
  const { width } = useWindowDimensions();
  const { data: stats } = useFocusLoad(() => getLockerStats(db));
  const [slot, setSlot] = useState<GearSlot>('hat');
  const [taps, setTaps] = useState(0);
  const hop = useSharedValue(0);
  const jump = useAnimatedStyle(() => ({ transform: [{ translateY: hop.get() }] }));
  if (!stats) {
    return (
      <Screen>
        <SkeletonScreen rows={4} />
      </Screen>
    );
  }
  const outfit = outfitFrom(settings);
  const have = (s?: GearSlot) => GEAR.filter((g) => (!s || g.slot === s) && unlocked(g, stats)).length;
  const next = nextUnlock(stats);
  const bounce = () => {
    if (!reduce) hop.set(withSequence(withTiming(-10, { duration: 120 }), withSpring(0, { damping: 7, stiffness: 240 })));
  };
  const toggle = (g: Gear) => {
    update(toSaved({ ...outfit, [g.slot]: outfit[g.slot] === g.id ? null : g.id }));
    bounce();
  };
  const dressed = SLOTS.some((s) => outfit[s.slot]);

  return (
    <Screen>
      <View style={{ marginHorizontal: -GUTTER, marginTop: -GUTTER }}>
        <Pressable
          onPress={() => {
            setTaps((n) => n + 1);
            bounce();
          }}
          accessibilityRole="button"
          accessibilityLabel="Say hello to Pip"
        >
          <Animated.View style={jump}>
            <PipStage outfit={outfit} height={290} mood={taps ? HAPPY[taps % HAPPY.length] : 'happy'} />
          </Animated.View>
          {taps > 0 && (
            <Animated.View key={taps} entering={FadeIn.duration(180)} style={{ position: 'absolute', top: space.sm, left: GUTTER, right: GUTTER, alignItems: 'center' }}>
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: radius.md, borderWidth: 2, borderColor: '#14213A', paddingHorizontal: space.md, paddingVertical: space.xs }}>
                <Txt variant="callout" weight="700" color="#14213A" center accessibilityLiveRegion="polite">
                  {pipLine(outfit, taps - 1)}
                </Txt>
              </View>
            </Animated.View>
          )}
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Txt variant="title2" style={{ flex: 1 }}>
          {have()} of {GEAR.length} earned
        </Txt>
        {dressed && <Button size="md" full={false} kind="tertiary" title="Take it all off" onPress={() => update(toSaved(BARE))} />}
      </View>
      {have() > 1 && (
        <Button
          kind="secondary"
          icon="swap"
          title="Surprise me"
          onPress={() => {
            update(toSaved(surprise(stats, outfit)));
            bounce();
          }}
        />
      )}

      {next && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginHorizontal: -GUTTER, padding: space.md, paddingHorizontal: GUTTER, backgroundColor: colors.cta }}>
          <GearPreview gear={next} size={72} />
          <View style={{ flex: 1, gap: 6 }}>
            <Txt variant="headline" color={colors.onCta}>
              Closest to earning: {next.title}
            </Txt>
            <Txt variant="footnote" weight="600" color={colors.onCta}>
              {next.how}. You’re at {Math.floor(stats[next.stat])} of {next.need}.
            </Txt>
            <ProgressBar value={stats[next.stat] / next.need} height={9} color={colors.onCta} track="rgba(20,33,58,0.2)" label={next.how} />
          </View>
        </View>
      )}

      <Segmented label="Kind of item" value={slot} onChange={setSlot} options={SLOTS.map((s) => ({ value: s.slot, label: s.title }))} />
      <Txt variant="footnote" tone="secondary">
        {ABOUT[slot]} You have {have(slot)} of {GEAR.filter((g) => g.slot === slot).length}.
      </Txt>
      <Animated.View key={slot} entering={FadeIn.duration(220)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {GEAR.filter((g) => g.slot === slot).map((g) => {
          const open = unlocked(g, stats);
          const on = outfit[g.slot] === g.id;
          const now = Math.min(stats[g.stat], g.need);
          return (
            <Pressy
              key={g.id}
              onPress={() => toggle(g)}
              disabled={!open}
              sink={3}
              accessibilityLabel={open ? `${g.title}. ${on ? 'On' : 'Tap to use'}` : `${g.title}, locked. ${g.how}. ${Math.floor(now)} of ${g.need}`}
              accessibilityState={{ selected: on, disabled: !open }}
              style={{
                flexBasis: width < 700 ? '46%' : 190,
                flexGrow: 1,
                maxWidth: width < 700 ? '48.5%' : 230,
                alignItems: 'center',
                justifyContent: 'flex-start',
                gap: 6,
                padding: space.sm,
                paddingTop: space.md,
                borderRadius: radius.lg,
                borderWidth: open ? 2 : 0,
                borderBottomWidth: open ? 5 : 0,
                borderColor: on ? colors.accent : colors.border,
                backgroundColor: on ? colors.accentSoft : open ? colors.surface : colors.surfaceMuted,
              }}
            >
              <View style={{ opacity: open ? 1 : 0.4 }}>
                <GearPreview gear={g} size={84} />
              </View>
              <Txt variant="headline" center>
                {g.title}
              </Txt>
              {open ? (
                <Txt variant="footnote" weight="700" tone={on ? 'accent' : 'secondary'} center>
                  {on ? 'On' : 'Tap to use'}
                </Txt>
              ) : (
                <View style={{ alignSelf: 'stretch', gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
                    <Icon name="lock" solid size={14} color={colors.textSecondary} />
                    <Txt variant="footnote" tone="secondary" center style={{ flexShrink: 1 }}>
                      {g.how}
                    </Txt>
                  </View>
                  <ProgressBar value={now / g.need} height={7} color={colors.topics[0]} track={colors.border} label={g.how} />
                </View>
              )}
            </Pressy>
          );
        })}
      </Animated.View>
    </Screen>
  );
}
