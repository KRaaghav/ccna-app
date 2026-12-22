// Pip's locker: try on gear you've unlocked, and see what earns the rest.

import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Mascot } from '../components/Mascot';
import { Icon, Pressy, ProgressBar, Screen, SectionHeader, SkeletonScreen, Txt } from '../components/ui';
import { useFocusLoad } from '../hooks/useLoad';
import { useSettings } from '../hooks/useSettings';
import { getLockerStats } from '../lib/db';
import { Gear, GEAR, GearSlot, unlocked } from '../lib/locker';
import { GUTTER, radius, space, useTheme } from '../theme';

const SLOTS: { slot: GearSlot; title: string }[] = [
  { slot: 'hat', title: 'Hats' },
  { slot: 'extra', title: 'Extras' },
];

export default function Locker() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { settings, update } = useSettings();
  const { data: stats } = useFocusLoad(() => getLockerStats(db));
  if (!stats) {
    return (
      <Screen>
        <SkeletonScreen rows={4} />
      </Screen>
    );
  }
  const have = GEAR.filter((g) => unlocked(g, stats)).length;
  const worn = (g: Gear) => (g.slot === 'hat' ? settings.pipHat : settings.pipExtra) === g.id;
  const toggle = (g: Gear) => update(g.slot === 'hat' ? { pipHat: worn(g) ? null : g.id } : { pipExtra: worn(g) ? null : g.id });

  return (
    <Screen>
      <View style={{ marginHorizontal: -GUTTER, marginTop: -GUTTER, backgroundColor: colors.accentSoft, alignItems: 'center', paddingTop: space.lg, paddingBottom: space.md, gap: space.xs }}>
        <Animated.View key={`${settings.pipHat}-${settings.pipExtra}`} entering={ZoomIn.springify().damping(11)}>
          <Mascot size={190} mood="happy" />
        </Animated.View>
        <Txt variant="headline" >
          {have} of {GEAR.length} unlocked
        </Txt>
      </View>
      {SLOTS.map(({ slot, title }) => (
        <View key={slot} style={{ gap: space.sm }}>
          <SectionHeader title={title} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {GEAR.filter((g) => g.slot === slot).map((g) => {
              const open = unlocked(g, stats);
              const on = worn(g);
              const now = Math.min(stats[g.stat], g.need);
              return (
                <Pressy
                  key={g.id}
                  onPress={() => toggle(g)}
                  disabled={!open}
                  haptic="medium"
                  sink={3}
                  accessibilityLabel={open ? `${g.title}. ${on ? 'Wearing' : 'Tap to wear'}` : `${g.title}, locked. ${g.how}. ${Math.floor(now)} of ${g.need}`}
                  accessibilityState={{ selected: on, disabled: !open }}
                  style={{
                    flexBasis: '47%',
                    flexGrow: 1,
                    maxWidth: '49%',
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
                  <View style={{ opacity: open ? 1 : 0.35 }}>
                    <Mascot size={84} bob={false} wear={g.slot === 'hat' ? { hat: g.id } : { extra: g.id }} />
                  </View>
                  <Txt variant="headline" center>
                    {g.title}
                  </Txt>
                  {open ? (
                    <Txt variant="footnote" weight="700" tone={on ? 'accent' : 'secondary'} center>
                      {on ? 'Wearing' : 'Tap to wear'}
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
          </View>
        </View>
      ))}
    </Screen>
  );
}
