import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { Card, Chip, Row, Screen, Txt } from '../../components/legacy';
import { ADMIN_DISTANCES, CHEATSHEET, PORTS, TOOLS } from '../../data/reference';
import { useTheme } from '../../hooks/useTheme';
import { Base, binaryToIp, convertNumber, ipToBases, wildcardRange } from '../../lib/convert';
import { maskToPrefix, parseCidr, prefixToMask, subnetInfo, wildcardFromPrefix } from '../../lib/subnet';
import { radius, space } from '../../lib/theme';

function Field({ value, onChange, placeholder, label }: { value: string; onChange: (t: string) => void; placeholder: string; label: string }) {
  const { colors } = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      autoCapitalize="none"
      autoCorrect={false}
      accessibilityLabel={label}
      style={{
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: space.md,
        fontSize: 17,
        fontFamily: 'Menlo',
        color: colors.text,
      }}
    />
  );
}

function KV({ k, v }: { k: string; v: string | number }) {
  return (
    <Row style={{ justifyContent: 'space-between' }} accessible accessibilityLabel={`${k}: ${v}`}>
      <Txt muted variant="caption">
        {k}
      </Txt>
      <Txt variant="mono" selectable style={{ flexShrink: 1, textAlign: 'right' }}>
        {String(v)}
      </Txt>
    </Row>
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
      ) : (
        <Txt muted>{error}</Txt>
      )}
    </>
  );
}

function Converter() {
  const [mode, setMode] = useState<Base | 'ip'>('dec');
  const [input, setInput] = useState('192');
  const num = mode !== 'ip' ? convertNumber(input, mode) : null;
  const ip = mode === 'ip' ? ipToBases(input) ?? (binaryToIp(input) ? ipToBases(binaryToIp(input)!) : null) : null;
  return (
    <>
      <Row style={{ flexWrap: 'wrap' }}>
        {(['dec', 'bin', 'hex', 'ip'] as const).map((m) => (
          <Chip key={m} label={{ dec: 'Decimal', bin: 'Binary', hex: 'Hex', ip: 'IP address' }[m]} selected={mode === m} onPress={() => setMode(m)} />
        ))}
      </Row>
      <Field
        value={input}
        onChange={setInput}
        placeholder={mode === 'ip' ? '192.168.1.10 or 11000000.10101000.00000001.00001010' : 'Number'}
        label="Value to convert"
      />
      <Card>
        {num && (
          <>
            <KV k="Decimal" v={num.dec} />
            <KV k="Binary" v={num.bin} />
            <KV k="Hex" v={num.hex} />
          </>
        )}
        {ip && (
          <>
            <KV k="Binary" v={ip.bin} />
            <KV k="Hex" v={ip.hex} />
            <KV k="As one number" v={ip.int} />
          </>
        )}
        {!num && !ip && <Txt muted>Enter a valid value.</Txt>}
      </Card>
      <Card alt>
        <Txt variant="caption" muted>
          Octet bit values: 128 64 32 16 8 4 2 1
        </Txt>
      </Card>
    </>
  );
}

function Wildcard() {
  const [mask, setMask] = useState('255.255.255.192');
  const [addr, setAddr] = useState('10.1.4.0');
  const [wild, setWild] = useState('0.0.3.255');
  let fromMask = '';
  try {
    const p = mask.trim().startsWith('/') ? Number(mask.trim().slice(1)) : maskToPrefix(mask);
    fromMask = `${wildcardFromPrefix(p)}  (/${p}, mask ${prefixToMask(p)})`;
  } catch {
    fromMask = 'Enter a mask like 255.255.255.0 or /24';
  }
  const range = wildcardRange(addr, wild);
  return (
    <>
      <Txt variant="label">Mask → wildcard</Txt>
      <Field value={mask} onChange={setMask} placeholder="255.255.255.0 or /24" label="Subnet mask" />
      <Card>
        <KV k="Wildcard" v={fromMask} />
      </Card>
      <Txt variant="label">What does an ACL entry match?</Txt>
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
          <Txt muted>Enter a valid address and contiguous wildcard.</Txt>
        )}
      </Card>
    </>
  );
}

function Search<T>({ items, render, keys }: { items: T[]; render: (t: T, i: number) => React.ReactNode; keys: (t: T) => string }) {
  const [q, setQ] = useState('');
  const filtered = items.filter((i) => keys(i).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <Field value={q} onChange={setQ} placeholder="Search" label="Search" />
      {filtered.map(render)}
      {!filtered.length && <Txt muted>No matches.</Txt>}
    </>
  );
}

export default function Tool() {
  const { tool } = useLocalSearchParams<{ tool: string }>();
  const { colors } = useTheme();
  const meta = TOOLS.find((t) => t.id === tool);
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: meta?.title ?? 'Tool' }} />
      {tool === 'subnet' && <SubnetCalc />}
      {tool === 'convert' && <Converter />}
      {tool === 'wildcard' && <Wildcard />}
      {tool === 'ports' && (
        <Search
          items={PORTS}
          keys={(p) => `${p.port} ${p.name} ${p.transport} ${p.use}`}
          render={(p) => (
            <Card key={p.name}>
              <Row>
                <Txt variant="label" style={{ flex: 1 }}>
                  {p.name}
                </Txt>
                <Txt variant="mono" color={colors.accent}>
                  {p.transport} {p.port}
                </Txt>
              </Row>
              <Txt variant="caption" muted>
                {p.use}
              </Txt>
            </Card>
          )}
        />
      )}
      {tool === 'ad' && (
        <Card>
          {ADMIN_DISTANCES.map((a) => (
            <KV key={a.source} k={a.source} v={a.ad} />
          ))}
          <Txt variant="caption" muted>
            Lower AD wins when two sources know the same prefix. Longest prefix match is checked first.
          </Txt>
        </Card>
      )}
      {tool === 'cheatsheet' && (
        <Search
          items={CHEATSHEET}
          keys={(c) => `${c.topic} ${c.cmd} ${c.what}`}
          render={(c, i) => (
            <View key={i} style={{ gap: 2 }}>
              <Txt variant="caption" color={colors.accent}>
                {c.topic}
              </Txt>
              <Txt variant="mono" selectable>
                {c.cmd}
              </Txt>
              <Txt variant="caption" muted>
                {c.what}
              </Txt>
            </View>
          )}
        />
      )}
    </Screen>
  );
}
