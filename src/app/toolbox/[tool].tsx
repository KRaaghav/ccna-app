import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { BitBoard, BlockRuler } from '../../components/SubnetPictures';
import { Card, EmptyState, Icon, ListGroup, ListRow, Pressy, Screen, Segmented, Txt } from '../../components/ui';
import { ADMIN_DISTANCES, CHEATSHEET, PORTS, TOOLS } from '../../data/reference';
import { Base, binaryToIp, convertNumber, ipToBases, wildcardRange } from '../../lib/convert';
import { maskToPrefix, parseCidr, prefixToMask, subnetInfo, wildcardFromPrefix } from '../../lib/subnet';
import { radius, space, type, useTheme } from '../../theme';

function Field({ value, onChange, placeholder, label, mono = true }: { value: string; onChange: (t: string) => void; placeholder: string; label: string; mono?: boolean }) {
  const { colors } = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={colors.textTertiary}
      autoCapitalize="none"
      autoCorrect={false}
      spellCheck={false}
      clearButtonMode="while-editing"
      accessibilityLabel={label}
      style={[
        mono ? type.mono : type.body,
        { fontSize: 17, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, borderRadius: radius.md, padding: space.sm, minHeight: 48, color: colors.text },
      ]}
    />
  );
}

function KV({ k, v }: { k: string; v: string | number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm, minHeight: 28, alignItems: 'center' }} accessible accessibilityLabel={`${k}: ${v}`}>
      <Txt variant="subhead" tone="secondary">
        {k}
      </Txt>
      <Txt variant="mono" selectable style={{ flexShrink: 1, textAlign: 'right', fontSize: 15 }}>
        {String(v)}
      </Txt>
    </View>
  );
}

function SubnetCalc() {
  const [input, setInput] = useState('192.168.10.77/27');
  let info: ReturnType<typeof subnetInfo> | null = null;
  let error = '';
  try {
    const { ip, prefix } = parseCidr(input);
    info = subnetInfo(ip, prefix);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Field value={input} onChange={setInput} placeholder="10.1.2.3/20 or 10.1.2.3 255.255.240.0" label="Address and prefix" />
      {info ? (
        <>
        <BitBoard ip={info.ip} prefix={info.prefix} />
        <BlockRuler ip={info.ip} prefix={info.prefix} />
        <Card>
          <KV k="Network" v={`${info.network}/${info.prefix}`} />
          <KV k="Broadcast" v={info.broadcast} />
          <KV k="First host" v={info.firstHost} />
          <KV k="Last host" v={info.lastHost} />
          <KV k="Usable hosts" v={info.hosts.toLocaleString()} />
          <KV k="Subnet mask" v={info.mask} />
          <KV k="Wildcard" v={info.wildcard} />
          <KV k="Block size" v={info.blockSize.toLocaleString()} />
        </Card>
        </>
      ) : (
        <Txt variant="callout" tone="secondary">
          {error}
        </Txt>
      )}
    </>
  );
}

/** One octet as eight switches. Tap a bit to flip it. */
function OctetSwitches({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: space.xs }}>
      <Txt variant="headline">One octet, bit by bit</Txt>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {[128, 64, 32, 16, 8, 4, 2, 1].map((bit) => {
          const on = (value & bit) !== 0;
          return (
            <View key={bit} style={{ flex: 1, gap: 4 }}>
              <Txt variant="caption" tone="secondary" center maxFontSizeMultiplier={1.1}>
                {bit}
              </Txt>
              <Pressy
                haptic="selection"
                sink={2}
                hitSlop={2}
                onPress={() => onChange(value ^ bit)}
                accessibilityRole="switch"
                accessibilityLabel={`Bit worth ${bit}`}
                accessibilityState={{ checked: on }}
                style={{ height: 52, alignItems: 'center', borderRadius: 9, borderWidth: 2, borderBottomWidth: 4, borderColor: on ? colors.accent : colors.border, backgroundColor: on ? colors.accent : colors.surface }}
              >
                <Txt variant="title3" color={on ? colors.onAccent : colors.text} maxFontSizeMultiplier={1.1}>
                  {on ? 1 : 0}
                </Txt>
              </Pressy>
            </View>
          );
        })}
      </View>
      <Txt variant="footnote" tone="secondary">
        Tap a bit to flip it. The bits that are on add up to {value}.
      </Txt>
    </View>
  );
}

function Converter() {
  const [mode, setMode] = useState<Base | 'ip'>('dec');
  const [input, setInput] = useState('192');
  const num = mode !== 'ip' ? convertNumber(input, mode) : null;
  const asIp = mode === 'ip' ? (ipToBases(input) ?? (binaryToIp(input) ? ipToBases(binaryToIp(input)!) : null)) : null;
  return (
    <>
      <Segmented
        label="Convert from"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'dec', label: 'Decimal' },
          { value: 'bin', label: 'Binary' },
          { value: 'hex', label: 'Hex' },
          { value: 'ip', label: 'IP' },
        ]}
      />
      <Field value={input} onChange={setInput} placeholder={mode === 'ip' ? '192.168.1.10 or dotted binary' : 'Number'} label="Value to convert" />
      <Card>
        {num && (
          <>
            <KV k="Decimal" v={num.dec} />
            <KV k="Binary" v={num.bin} />
            <KV k="Hex" v={num.hex} />
          </>
        )}
        {asIp && (
          <>
            <KV k="Binary" v={asIp.bin} />
            <KV k="Hex" v={asIp.hex} />
            <KV k="As one number" v={asIp.int} />
          </>
        )}
        {!num && !asIp && (
          <Txt variant="callout" tone="secondary">
            Enter a valid value.
          </Txt>
        )}
      </Card>
      {num && Number(num.dec) <= 255 && (
        <OctetSwitches
          value={Number(num.dec)}
          onChange={(v) => {
            const n = convertNumber(String(v), 'dec');
            if (n && mode !== 'ip') setInput(n[mode]);
          }}
        />
      )}
    </>
  );
}

function Wildcard() {
  const [mask, setMask] = useState('255.255.255.192');
  const [addr, setAddr] = useState('10.1.4.0');
  const [wild, setWild] = useState('0.0.3.255');
  let fromMask: string | null = null;
  try {
    const p = mask.trim().startsWith('/') ? Number(mask.trim().slice(1)) : maskToPrefix(mask);
    fromMask = `${wildcardFromPrefix(p)} (/${p}, ${prefixToMask(p)})`;
  } catch {
    fromMask = null;
  }
  const range = wildcardRange(addr, wild);
  return (
    <>
      <Txt variant="headline">Mask → wildcard</Txt>
      <Field value={mask} onChange={setMask} placeholder="255.255.255.0 or /24" label="Subnet mask" />
      <Card>{fromMask ? <KV k="Wildcard" v={fromMask} /> : <Txt tone="secondary">Enter a mask like 255.255.255.0 or /24</Txt>}</Card>
      <Txt variant="headline">What does an ACL entry match?</Txt>
      <Field value={addr} onChange={setAddr} placeholder="Address" label="ACL address" />
      <Field value={wild} onChange={setWild} placeholder="Wildcard" label="ACL wildcard" />
      <Card>
        {range ? (
          <>
            <KV k="From" v={range.first} />
            <KV k="To" v={range.last} />
            <KV k="Addresses" v={range.count.toLocaleString()} />
          </>
        ) : (
          <Txt tone="secondary">Enter a valid address and a contiguous wildcard.</Txt>
        )}
      </Card>
    </>
  );
}

function Search<T>({ items, render, keys, placeholder }: { items: T[]; render: (t: T, i: number) => React.ReactNode; keys: (t: T) => string; placeholder: string }) {
  const [q, setQ] = useState('');
  const filtered = items.filter((i) => keys(i).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <Field value={q} onChange={setQ} placeholder={placeholder} label="Search" mono={false} />
      {filtered.length ? filtered.map(render) : <EmptyState icon="question" title="No matches" body="Try a different word, port number or command." />}
    </>
  );
}

export default function Tool() {
  const { tool } = useLocalSearchParams<{ tool: string }>();
  const { colors } = useTheme();
  const meta = TOOLS.find((t) => t.id === tool);
  return (
    <Screen keyboard>
      <Stack.Screen options={{ title: meta?.title ?? 'Tool' }} />
      {tool === 'subnet' && <SubnetCalc />}
      {tool === 'convert' && <Converter />}
      {tool === 'wildcard' && <Wildcard />}
      {tool === 'ports' && (
        <Search
          items={PORTS}
          placeholder="Search ports, e.g. 443 or DNS"
          keys={(p) => `${p.port} ${p.name} ${p.transport} ${p.use}`}
          render={(p) => (
            <Card key={p.name} style={{ gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Txt variant="headline" style={{ flex: 1 }}>
                  {p.name}
                </Txt>
                <Txt variant="mono" color={colors.accent}>
                  {p.transport} {p.port}
                </Txt>
              </View>
              <Txt variant="footnote" tone="secondary">
                {p.use}
              </Txt>
            </Card>
          )}
        />
      )}
      {tool === 'ad' && (
        <>
          <ListGroup>
            {ADMIN_DISTANCES.map((a) => (
              <ListRow key={a.source} title={a.source} value={String(a.ad)} />
            ))}
          </ListGroup>
          <View style={{ flexDirection: 'row', gap: space.xs }}>
            <Icon name="info" size={18} color={colors.textSecondary} />
            <Txt variant="footnote" tone="secondary" style={{ flex: 1 }}>
              The longest prefix match is checked first. For the same prefix, the lower AD wins.
            </Txt>
          </View>
        </>
      )}
      {tool === 'cheatsheet' && (
        <Search
          items={CHEATSHEET}
          placeholder="Search commands, e.g. ospf"
          keys={(c) => `${c.topic} ${c.cmd} ${c.what}`}
          render={(c, i) => (
            <Card key={i} style={{ gap: 4 }}>
              <Txt variant="caption" tone="accent" weight="700">
                {c.topic}
              </Txt>
              <Txt variant="mono" selectable>
                {c.cmd}
              </Txt>
              <Txt variant="footnote" tone="secondary">
                {c.what}
              </Txt>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
