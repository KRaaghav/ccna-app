import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { PressableCard, Row, Screen, SectionTitle, Txt } from '../../components/legacy';
import { LABS } from '../../data/labs';
import { useFocusLoad } from '../../hooks/useLoad';
import { useTheme } from '../../hooks/useTheme';
import { getLabsDone, getSubnetStats } from '../../lib/db';

function Item({ icon, title, body, onPress }: { icon: string; title: string; body: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableCard onPress={onPress} accessibilityLabel={`${title}. ${body}`}>
      <Row>
        <Txt style={{ fontSize: 28 }}>{icon}</Txt>
        <View style={{ flex: 1 }}>
          <Txt variant="label">{title}</Txt>
          <Txt variant="caption" muted>
            {body}
          </Txt>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </Row>
    </PressableCard>
  );
}

export default function Lab() {
  const db = useSQLiteContext();
  const { data } = useFocusLoad(async () => ({ subnet: await getSubnetStats(db), labs: await getLabsDone(db) }));
  const go = (kind: string) => router.push({ pathname: '/subnet', params: { kind } });

  return (
    <Screen>
      <Txt variant="title" accessibilityRole="header">
        Lab
      </Txt>
      <Txt muted>Hands-on practice: subnetting, the command line and real configs.</Txt>

      <SectionTitle>Subnet trainer</SectionTitle>
      <Txt variant="caption" muted>
        {data ? `${data.subnet.solved} solved so far` : ' '}
      </Txt>
      <Item icon="🧮" title="IPv4 subnetting" body="Network, broadcast, hosts, masks and wildcards" onPress={() => go('ipv4')} />
      <Item icon="🧩" title="VLSM" body="Carve a /24 into right-sized subnets" onPress={() => go('vlsm')} />
      <Item icon="6️⃣" title="IPv6" body="Shorten, expand and EUI-64" onPress={() => go('ipv6')} />

      <SectionTitle>Command line</SectionTitle>
      <Item icon="💻" title="IOS simulator" body="Free-play terminal with ? help and tab-complete" onPress={() => router.push('/simulator')} />
      <Item
        icon="🛠️"
        title="Guided labs"
        body={`${data?.labs.size ?? 0}/${LABS.length} complete • VLANs, OSPF, ACLs, NAT and more`}
        onPress={() => router.push('/labs')}
      />

      <SectionTitle>Toolbox</SectionTitle>
      <Item icon="🧰" title="Calculators & references" body="Subnet calc, converters, ports, AD table, cheat sheet" onPress={() => router.push('/toolbox')} />
    </Screen>
  );
}
