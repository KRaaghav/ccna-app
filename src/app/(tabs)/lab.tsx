// Labs tab, in three parts: guided labs on a rack, broken networks to fix, and tools.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { Cursor, LabUnits, Rack, Unit } from '../../components/Rack';
import { TicketList } from '../../components/TicketList';
import { Button, Card, Columns, Icon, ListGroup, ListRow, Pressy, Screen, SectionHeader, Segmented, Txt } from '../../components/ui';
import { LABS } from '../../data/labs';
import { benchById, isTicket, TICKETS } from '../../data/tickets';
import { TOOL_ICONS, TOOLS } from '../../data/reference';
import { useView } from '../../hooks/useView';
import { useFocusLoad } from '../../hooks/useLoad';
import { getLabsDone, getOpenLabs, getRushBest, getSubnetStats } from '../../lib/db';
import { space, useTheme } from '../../theme';

const LEVEL = ['', 'Beginner', 'Intermediate', 'Advanced'];

export default function Labs() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [view, setView] = useView(['guided', 'tickets', 'tools'] as const);
  const { data } = useFocusLoad(async () => ({ subnet: await getSubnetStats(db), labs: await getLabsDone(db), rush: await getRushBest(db), open: await getOpenLabs(db) }));
  const go = (kind: string) => router.push({ pathname: '/subnet', params: { kind } });
  const labsDone = LABS.filter((l) => data?.labs.has(l.id)).length;
  const fixed = TICKETS.filter((t) => data?.labs.has(t.id)).length;
  const nextId = data ? LABS.find((l) => !data.labs.has(l.id))?.id : undefined;

  const nextLab = LABS.find((l) => l.id === nextId);
  const resume = data?.open.last ? benchById(data.open.last) : undefined;

  return (
    <Screen tab wide title="Labs">
      <Segmented
        label="Part of Labs"
        value={view}
        onChange={setView}
        options={[
          { value: 'guided', label: 'Guided' },
          { value: 'tickets', label: 'Fix it' },
          { value: 'tools', label: 'Tools' },
        ]}
      />

      {view === 'guided' && (
        <Columns left={<>
          <Txt variant="callout" tone="secondary">
            Set up a network on simulated Cisco gear, one step at a time. You can’t break anything, and every step can show you what to type.
          </Txt>
      {resume ? (
        <Card style={{ gap: space.sm }}>
          <View style={{ gap: 2 }}>
            <Txt variant="subhead" weight="700">
              {isTicket(resume) ? 'You started this ticket' : 'You started this lab'}
            </Txt>
            <Txt variant="title2">{resume.title}</Txt>
            <Txt variant="callout">Your commands are saved, so you can carry on from where you stopped.</Txt>
          </View>
          <Button title={isTicket(resume) ? 'Continue this ticket' : 'Continue this lab'} icon="play" onPress={() => router.push({ pathname: '/labs/[id]', params: { id: resume.id } })} />
        </Card>
      ) : nextLab && (
        <Card style={{ gap: space.sm }}>
          <View style={{ gap: 2 }}>
            <Txt variant="subhead" weight="700">
              {labsDone ? 'Your next lab' : 'Start here'}
            </Txt>
            <Txt variant="title2">
              {nextLab.title}
            </Txt>
            <Txt variant="callout">
              {nextLab.summary} {nextLab.tasks.length} steps, and every step can show you what to type.
            </Txt>
          </View>
          <Button title={labsDone ? 'Start this lab' : 'Start your first lab'} icon="play" onPress={() => router.push({ pathname: '/labs/[id]', params: { id: nextLab.id } })} />
        </Card>
      )}

          <Button kind="secondary" icon="list" title="See what each lab covers" onPress={() => router.push('/labs')} />
          </>} right={<>
          <SectionHeader title="All labs" action={<Txt variant="subhead" weight="700" tone="secondary">{labsDone} of {LABS.length} done</Txt>} />
      <Rack>
        <LabUnits
          onOpen={(id) => router.push({ pathname: '/labs/[id]', params: { id } })}
          labs={LABS.map((l) => {
            const state = data?.labs.has(l.id) ? 'done' : l.id === nextId ? 'next' : 'todo';
            return { id: l.id, title: l.title, state, detail: data?.open.ids.has(l.id) ? 'Started, not finished' : state === 'done' ? 'Done' : `${LEVEL[l.difficulty]}, ${l.tasks.length} steps` };
          })}
        />

      </Rack>
        </>} />
      )}

      {view === 'tickets' && (
        <>
          <Txt variant="callout" tone="secondary">
            These networks are already set up, and something is wrong. Look around with show commands, find the cause and fix it, like a real help desk.
          </Txt>
          <SectionHeader title="Repair tickets" action={<Txt variant="subhead" weight="700" tone="secondary">{fixed} of {TICKETS.length} fixed</Txt>} />
          <TicketList done={data?.labs} open={data?.open.ids} />
        </>
      )}

      {view === 'tools' && (
        <>
          <Txt variant="callout" tone="secondary">
            Short drills, a place to try commands, and calculators.
          </Txt>
          <Columns left={
          <Rack>
          <Unit>
            <View style={{ paddingVertical: space.sm, gap: space.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Txt variant="headline" color={colors.plateInk} style={{ flex: 1 }}>
                  Subnet practice
                </Txt>
                <Txt variant="footnote" color={colors.plateMuted}>
                  {data?.subnet.solved ?? 0} solved
                </Txt>
              </View>
              <Txt variant="footnote" color={colors.plateMuted}>
                Pick one to start. IPv4: find the network, hosts and mask. VLSM: split a network into right-sized pieces. IPv6: shorten and expand addresses.
              </Txt>
              <View style={{ flexDirection: 'row', gap: space.xs }}>
                <Button size="md" kind="secondary" title="IPv4" accessibilityHint="Network, broadcast, hosts, masks and wildcards" onPress={() => go('ipv4')} style={{ flex: 1, paddingHorizontal: space.xxs }} />
                <Button size="md" kind="secondary" title="VLSM" accessibilityHint="Split a /24 into right-sized subnets" onPress={() => go('vlsm')} style={{ flex: 1, paddingHorizontal: space.xxs }} />
                <Button size="md" kind="secondary" title="IPv6" accessibilityHint="Shorten, expand and EUI-64" onPress={() => go('ipv6')} style={{ flex: 1, paddingHorizontal: space.xxs }} />
              </View>
            </View>
          </Unit>
          <Pressy onPress={() => router.push('/simulator')} pressScale={0.985} sink={2} accessibilityLabel="Command line sandbox. A router and a switch to try any command on.">
            <Unit color="#34434F">
              <View style={{ paddingVertical: space.sm, gap: space.xs }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                  <Txt variant="headline" color="#FFFFFF" style={{ flex: 1 }}>
                    Command line sandbox
                  </Txt>
                  <Txt variant="footnote" color="#D5DEE6">
                    No task, no score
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
        <Pressy onPress={() => router.push('/port-rush')} pressScale={0.985} sink={2} accessibilityLabel={`Port Rush. 60-second port game. Best score ${data?.rush ?? 0}.`}>
          <Unit color="#1F5FBF">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm }}>
              <Icon name="bolt" solid size={34} color={colors.cta} />
              <View style={{ flex: 1 }}>
                <Txt variant="title3" color="#FFFFFF">
                  Port Rush
                </Txt>
                <Txt variant="footnote" color="#DCE9FF">
                  Match services to port numbers in 60 seconds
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
          </Rack>
          } right={<>
          <SectionHeader title="Calculators and lookups" />
          <ListGroup>
            {TOOLS.map((t) => (
              <ListRow key={t.id} icon={TOOL_ICONS[t.id]} title={t.title} subtitle={t.body} onPress={() => router.push({ pathname: '/toolbox/[tool]', params: { tool: t.id } })} />
            ))}
          </ListGroup>
          </>} />
        </>
      )}
    </Screen>
  );
}
