// Full-screen moment for new badges and for finishing every daily challenge.

import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useHaptics } from '../hooks/useHaptics';
import { Badge } from '../lib/badges';
import { GEAR, GearId } from '../lib/locker';
import { PASS_BONUS_XP } from '../lib/weekly';
import { space, useTheme } from '../theme';
import { Confetti } from './Confetti';
import { Mascot } from './Mascot';
import { GearPreview } from './PipStage';
import { Medal } from './Medal';
import { Button, Txt } from './ui';

export interface Reward {
  badges: Badge[];
  gear: GearId[];
  sweepXp?: number;
  /** The weekly pass was just filled. */
  passFilled?: boolean;
}

export function RewardModal({ badges, gear, sweepXp, passFilled, onClose }: Reward & { onClose: () => void }) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  useEffect(() => {
    const t = setTimeout(() => haptics.win(), 350);
    return () => clearTimeout(t);
    // Plays once when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const title = passFilled ? 'Weekly pass complete' : badges.length > 1 ? `${badges.length} new badges` : badges.length === 1 ? 'New badge' : sweepXp ? 'All goals done' : 'New gear for Pip';
  const unlockedGear = GEAR.filter((g) => gear.includes(g.id));
  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.hero, padding: space.xl, gap: space.lg }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg }}>
          <Mascot size={110} mood="cheer" />
          <Txt variant="largeTitle" color={colors.onHero} center accessibilityRole="header">
            {title}
          </Txt>
          {passFilled ? (
            <Txt variant="body" color={colors.heroMuted} center>
              All six punches this week. +{PASS_BONUS_XP} XP
            </Txt>
          ) : null}
          {sweepXp ? (
            <Txt variant="body" color={colors.heroMuted} center>
              Every challenge finished today. +{sweepXp} XP
            </Txt>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.lg }}>
            {badges.map((b, i) => (
              <Animated.View key={b.id} entering={ZoomIn.delay(250 + i * 140).springify().damping(9)} style={{ width: 132, alignItems: 'center', gap: space.xs }}>
                <Medal badge={b} earned size={badges.length === 1 ? 128 : 92} />
                <Animated.View entering={FadeInDown.delay(400 + i * 140)}>
                  <Txt variant="headline" color={colors.onHero} center>
                    {b.title}
                  </Txt>
                  <Txt variant="footnote" color={colors.heroMuted} center>
                    {b.description}
                  </Txt>
                </Animated.View>
              </Animated.View>
            ))}
          </View>
          {unlockedGear.length > 0 && (
            <>
              {badges.length > 0 && (
                <Txt variant="title2" color={colors.onHero} center>
                  Unlocked for Pip
                </Txt>
              )}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.md }}>
                {unlockedGear.map((g, i) => (
                  <Animated.View key={g.id} entering={ZoomIn.delay(400 + i * 120).springify().damping(9)} style={{ width: 104, alignItems: 'center', gap: 4 }}>
                    <GearPreview gear={g} size={78} />
                    <Txt variant="footnote" weight="700" color={colors.onHero} center>
                      {g.title}
                    </Txt>
                  </Animated.View>
                ))}
              </View>
            </>
          )}
        </ScrollView>
        <View style={{ gap: space.xs, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
          <Button title="Continue" onPress={onClose} />
          {unlockedGear.length > 0 && (
            <Button
              kind="secondary"
              title="Open Pip’s locker"
              onPress={() => {
                onClose();
                router.push('/locker');
              }}
            />
          )}
        </View>
      </SafeAreaView>
      <Confetti />
    </Modal>
  );
}
