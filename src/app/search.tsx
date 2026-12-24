// Search every topic, command, port, flashcard and lab from one box.

import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Keyboard, TextInput, View } from 'react-native';
import { Icon, IconButton, IconName, Pressy, Screen, Txt } from '../components/ui';
import { Hit, HitKind, search } from '../lib/search';
import { fontFamilyMono, radius, space, topicColor, type, useTheme } from '../theme';

const GROUPS: { kind: HitKind; title: string; icon: IconName }[] = [
  { kind: 'topic', title: 'Topics', icon: 'book' },
  { kind: 'command', title: 'Commands', icon: 'terminal' },
  { kind: 'port', title: 'Ports', icon: 'server' },
  { kind: 'lab', title: 'Labs', icon: 'wrench' },
  { kind: 'card', title: 'Flashcards', icon: 'cards' },
];
const IDEAS = ['OSPF', 'VLAN', 'NAT', 'Port 443', 'show ip', 'STP', 'WPA3', 'JSON'];
const FIRST = 4;

export default function SearchScreen() {
  const { colors } = useTheme();
  const [q, setQ] = useState('');
  const [all, setAll] = useState<HitKind | null>(null);
  const hits = useMemo(() => search(q), [q]);
  const typed = q.trim().length >= 2;
  const change = (t: string) => {
    setQ(t);
    setAll(null);
  };
  return (
    <Screen keyboard>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingLeft: space.md, borderRadius: radius.md + 2, borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface, minHeight: 54 }}>
        <Icon name="search" size={22} color={colors.textSecondary} />
        <TextInput
          value={q}
          onChangeText={change}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          placeholder="Topic, command or port"
          placeholderTextColor={colors.textTertiary}
          accessibilityLabel="Search Uplink"
          style={[type.body, { flex: 1, color: colors.text, paddingVertical: space.sm, outlineWidth: 0 }]}
        />
        {q ? <IconButton icon="close" label="Clear search" color={colors.textSecondary} onPress={() => change('')} /> : null}
      </View>

      {!typed && (
        <View style={{ gap: space.sm }}>
          <Txt variant="title3">Look up anything</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
            {IDEAS.map((i) => (
              <Pressy key={i} onPress={() => change(i)} haptic="selection" sink={3} accessibilityLabel={`Search ${i}`} style={{ minHeight: 44, paddingHorizontal: space.md, justifyContent: 'center', borderRadius: radius.md, borderWidth: 2, borderBottomWidth: 5, borderColor: colors.border, backgroundColor: colors.surface }}>
                <Txt variant="subhead" weight="700">
                  {i}
                </Txt>
              </Pressy>
            ))}
          </View>
        </View>
      )}

      {typed && hits.length === 0 && (
        <View style={{ gap: space.xs, paddingTop: space.md }}>
          <Txt variant="title3">Nothing for “{q.trim()}”</Txt>
          <Txt variant="callout" tone="secondary">
            Try fewer words, or ask Pip in your own words.
          </Txt>
          <Pressy onPress={() => router.push({ pathname: '/tutor', params: { q: q.trim() } })} haptic="light" sink={3} accessibilityLabel="Ask Pip" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: colors.cta }}>
            <Txt variant="headline" color={colors.onCta}>
              Ask Pip
            </Txt>
          </Pressy>
        </View>
      )}

      {GROUPS.map((g) => {
        const list = hits.filter((h) => h.kind === g.kind);
        if (!list.length) return null;
        const shown = all === g.kind ? list : list.slice(0, FIRST);
        return (
          <View key={g.kind} style={{ gap: space.xs }}>
            <Txt variant="title3" accessibilityRole="header">
              {g.title}
            </Txt>
            {shown.map((h) => (
              <Result key={`${h.kind}${h.id}`} hit={h} icon={g.icon} />
            ))}
            {list.length > shown.length && (
              <Pressy onPress={() => setAll(g.kind)} haptic="selection" accessibilityLabel={`Show all ${list.length} ${g.title.toLowerCase()}`} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'flex-start' }}>
                <Txt variant="subhead" tone="accent" weight="700">
                  Show all {list.length}
                </Txt>
              </Pressy>
            )}
          </View>
        );
      })}
    </Screen>
  );
}

function Result({ hit, icon }: { hit: Hit; icon: IconName }) {
  const { colors } = useTheme();
  const opens = hit.kind === 'topic' || hit.kind === 'lab';
  const tint = hit.section ? topicColor(colors, hit.section) : colors.textSecondary;
  const body = (
    <>
      {hit.kind === 'topic' ? <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 5, borderColor: tint, backgroundColor: colors.background }} /> : <Icon name={icon} solid size={20} color={tint} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="headline" style={hit.kind === 'command' ? { fontFamily: fontFamilyMono, fontSize: 15 } : undefined}>
          {hit.title}
        </Txt>
        <Txt variant="subhead" tone="secondary">
          {hit.body}
        </Txt>
      </View>
      {opens && <Icon name="chevronRight" size={18} color={colors.textTertiary} />}
    </>
  );
  const row = { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'flex-start' as const, gap: space.sm, paddingVertical: space.sm, borderBottomWidth: 2, borderColor: colors.border };
  if (!opens) return <View style={row}>{body}</View>;
  return (
    <Pressy
      onPress={() => {
        Keyboard.dismiss();
        if (hit.kind === 'topic') router.push({ pathname: '/topic/[id]', params: { id: hit.id } });
        else router.push({ pathname: '/labs/[id]', params: { id: hit.id } });
      }}
      haptic="light"
      pressScale={0.99}
      accessibilityLabel={`${hit.title}. ${hit.body}`}
      style={row}
    >
      {body}
    </Pressy>
  );
}
