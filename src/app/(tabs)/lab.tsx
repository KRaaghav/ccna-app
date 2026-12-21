// Labs tab: subnet trainer, IOS simulator, guided labs and the toolbox.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Card, Icon, ListGroup, ListRow, ProgressBar, Screen, SectionHeader, Txt } from '../../components/ui';
import { LABS } from '../../data/labs';
import { useFocusLoad } from '../../hooks/useLoad';
import { getLabsDone, getSubnetStats } from '../../lib/db';
import { enter, space, useTheme } from '../../theme';

export default function Labs() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data } = useFocusLoad(async () => ({ subnet: await getSubnetStats(db), labs: await getLabsDone(db) }));
  const go = (kind: string) => router.push({ pathname: '/subnet', params: { kind } });
  const labsDone = data?.labs.size ?? 0;

  return (
    <Screen tab title="Labs" subtitle="HANDS-ON PRACTICE">
      <Animated.View entering={enter(0)}>
        <Card style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Icon name="terminal" solid color={colors.accent} />
            <Txt variant="headline" style={{ flex: 1 }}>
              Guided labs
            </Txt>
            <Txt variant="subhead" tone="secondary">
              {labsDone}/{LABS.length} done
            </Txt>
          </View>
          <ProgressBar value={labsDone / LABS.length} label="Labs completed" />
          <Txt variant="footnote" tone="secondary">
            Configure simulated routers and switches. Every task checks itself as you type.
          </Txt>
        </Card>
      </Animated.View>
      <Animated.View entering={enter(1)}>
        <ListGroup>
          <ListRow icon="list" title="All guided labs" subtitle="VLANs, OSPF, ACLs, NAT, SSH and more" onPress={() => router.push('/labs')} />
          <ListRow icon="terminal" title="IOS simulator" subtitle="Free-play router and switch CLI" onPress={() => router.push('/simulator')} />
        </ListGroup>
      </Animated.View>

      <SectionHeader title="Subnet trainer" action={data ? <Txt variant="footnote" tone="secondary">{data.subnet.solved} solved</Txt> : undefined} />
      <Animated.View entering={enter(2)}>
        <ListGroup>
          <ListRow icon="calculator" title="IPv4 subnetting" subtitle="Network, broadcast, hosts, masks, wildcards" onPress={() => go('ipv4')} />
          <ListRow icon="puzzle" iconColor={colors.topics[1]} title="VLSM" subtitle="Split a /24 into right-sized subnets" onPress={() => go('vlsm')} />
          <ListRow icon="globe" iconColor={colors.topics[0]} title="IPv6" subtitle="Shorten, expand and EUI-64" onPress={() => go('ipv6')} />
        </ListGroup>
      </Animated.View>

      <SectionHeader title="Toolbox" />
      <Animated.View entering={enter(3)}>
        <ListGroup>
          <ListRow icon="wrench" iconColor={colors.warning} title="Calculators & references" subtitle="Subnet calc, converters, ports, AD table, cheat sheet" onPress={() => router.push('/toolbox')} />
        </ListGroup>
      </Animated.View>
    </Screen>
  );
}
