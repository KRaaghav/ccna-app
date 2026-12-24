// Labs tab: a rack of gear. Guided labs are devices to bring online; the
// simulator, subnet trainer and toolbox are mounted below them.

import { LightStatusBar } from '../../components/LightStatusBar';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Cursor, LabUnits, Rack, Unit } from '../../components/Rack';
import { Button, Icon, Pressy, Screen, Txt } from '../../components/ui';
import { LABS } from '../../data/labs';
import { TICKETS } from '../../data/tickets';
import { useFocusLoad } from '../../hooks/useLoad';
import { getLabsDone, getRushBest, getSubnetStats } from '../../lib/db';
import { enter, space, useTheme } from '../../theme';

const LEVEL = ['', 'Beginner', 'Intermediate', 'Advanced'];

export default function Labs() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data } = useFocusLoad(async () => ({ subnet: await getSubnetStats(db), labs: await getLabsDone(db), rush: await getRushBest(db) }));
  const go = (kind: string) => router.push({ pathname: '/subnet', params: { kind } });
  const labsDone = LABS.filter((l) => data?.labs.has(l.id)).length;
  const fixed = TICKETS.filter((t) => data?.labs.has(t.id)).length;
  const nextId = data ? LABS.find((l) => !data.labs.has(l.id))?.id : undefined;

  return (
    <Screen tab background={colors.rack} ink={colors.onRack} title="Labs" headerRight={<Txt variant="headline" color={colors.onRack}>{labsDone} of {LABS.length} online</Txt>}>
      <LightStatusBar />
      <Txt variant="callout" color={colors.onRack} style={{ marginTop: -space.xs }}>
        Configure each device to bring it online. Every task checks itself as you type.
      </Txt>
      <Rack>
        <Pressy onPress={() => router.push('/port-rush')} haptic="medium" pressScale={0.985} sink={2} accessibilityLabel={`Port Rush. 60-second port game. Best score ${data?.rush ?? 0}.`}>
          <Unit color="#1F5FBF">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm }}>
              <Icon name="bolt" solid size={34} color={colors.cta} />
              <View style={{ flex: 1 }}>
                <Txt variant="title3" color="#FFFFFF">
                  Port Rush
                </Txt>
                <Txt variant="footnote" color="#DCE9FF">
                  60 seconds to plug in every service
                </Txt>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Txt variant="title3" color="#FFFFFF" style={{ fontVariant: ['tabular-nums'] }}>
                  {data?.rush ? data.rush : 'New'}
                </Txt>
                {data?.rush ? (
                  <Txt variant="footnote" color="#DCE9FF">
                    best
                  </Txt>
                ) : null}
              </View>
            </View>
          </Unit>
        </Pressy>
        <Pressy onPress={() => router.push('/tickets')} haptic="medium" pressScale={0.985} sink={2} accessibilityLabel={`Repair tickets. Broken networks to fix. ${fixed} of ${TICKETS.length} fixed.`}>
          <Unit color="#C40026">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm }}>
              <Icon name="wrench" solid size={32} color="#FFFFFF" />
              <View style={{ flex: 1 }}>
                <Txt variant="title3" color="#FFFFFF">
                  Repair tickets
                </Txt>
                <Txt variant="footnote" color="#FFE3E7">
                  Broken networks. Find out why.
                </Txt>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Txt variant="title3" color="#FFFFFF" style={{ fontVariant: ['tabular-nums'] }}>
                  {TICKETS.length - fixed || 'Done'}
                </Txt>
                {fixed < TICKETS.length && (
                  <Txt variant="footnote" color="#FFE3E7">
                    open
                  </Txt>
                )}
              </View>
            </View>
          </Unit>
        </Pressy>
        <LabUnits
          onOpen={(id) => router.push({ pathname: '/labs/[id]', params: { id } })}
          labs={LABS.map((l) => {
            const state = data?.labs.has(l.id) ? 'done' : l.id === nextId ? 'next' : 'todo';
            return { id: l.id, title: l.title, state, detail: state === 'done' ? `${LEVEL[l.difficulty]}, online` : state === 'next' ? `${LEVEL[l.difficulty]}, plug in next` : LEVEL[l.difficulty] };
          })}
        />

        <Animated.View entering={enter(1)}>
          <Pressy onPress={() => router.push('/simulator')} haptic="medium" pressScale={0.985} sink={2} accessibilityLabel="IOS simulator. Free-play router and switch command line.">
            <Unit color="#34434F">
              <View style={{ paddingVertical: space.sm, gap: space.xs }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                  <Txt variant="headline" color="#FFFFFF" style={{ flex: 1 }}>
                    IOS simulator
                  </Txt>
                  <Txt variant="footnote" color="#D5DEE6">
                    Free play
                  </Txt>
                </View>
                <View style={{ backgroundColor: colors.terminalBg, borderRadius: 5, padding: space.sm, gap: 4 }}>
                  <Txt variant="mono" color={colors.terminalText}>
                    R1&gt; enable
                  </Txt>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Txt variant="mono" color={colors.terminalText}>
                      R1# show ip route
                    </Txt>
                    <Cursor color={colors.terminalText} />
                  </View>
                </View>
              </View>
            </Unit>
          </Pressy>
        </Animated.View>

        <Animated.View entering={enter(2)}>
          <Unit>
            <View style={{ paddingVertical: space.sm, gap: space.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Txt variant="headline" color={colors.plateInk} style={{ flex: 1 }}>
                  Subnet trainer
                </Txt>
                <Txt variant="footnote" color={colors.plateMuted}>
                  {data?.subnet.solved ?? 0} solved
                </Txt>
              </View>
              <View style={{ flexDirection: 'row', gap: space.xs }}>
                <Button size="md" title="IPv4" accessibilityHint="Network, broadcast, hosts, masks and wildcards" onPress={() => go('ipv4')} style={{ flex: 1 }} />
                <Button size="md" title="VLSM" accessibilityHint="Split a /24 into right-sized subnets" onPress={() => go('vlsm')} style={{ flex: 1 }} />
                <Button size="md" title="IPv6" accessibilityHint="Shorten, expand and EUI-64" onPress={() => go('ipv6')} style={{ flex: 1 }} />
              </View>
            </View>
          </Unit>
        </Animated.View>

        <Animated.View entering={enter(3)}>
          <Pressy onPress={() => router.push('/toolbox')} haptic="medium" pressScale={0.985} sink={2} accessibilityLabel="Toolbox. Subnet calculator, converters, ports, AD table and cheat sheet.">
            <Unit color="#B9C7C4">
              <View style={{ paddingVertical: space.sm, gap: space.xs }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Icon name="wrench" solid size={26} color={colors.plateInk} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="headline" color={colors.plateInk}>
                      Toolbox drawer
                    </Txt>
                    <Txt variant="footnote" color={colors.plateMuted}>
                      Calculators, converters, ports, AD table, cheat sheet
                    </Txt>
                  </View>
                </View>
                <View style={{ alignSelf: 'center', width: 110, height: 12, borderRadius: 6, backgroundColor: '#5F6F70' }} />
              </View>
            </Unit>
          </Pressy>
        </Animated.View>
      </Rack>
      <Pressy onPress={() => router.push('/labs')} haptic="selection" accessibilityLabel="See what each lab covers" style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="list" solid size={20} color={colors.onRack} />
        <Txt variant="headline" color={colors.onRack}>
          See what each lab covers
        </Txt>
      </Pressy>
    </Screen>
  );
}
