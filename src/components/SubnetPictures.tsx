// Pictures for the subnet trainer: the address as bits, and its block on a ruler.

import React from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { subnetInfo, VlsmProblem } from '../lib/subnet';
import { bitRows, blockView } from '../lib/subnetView';
import { inkOn, radius, space, useTheme } from '../theme';
import { Txt } from './ui';

/** Four rows of eight switches. Network bits are blue, host bits orange. */
export function BitBoard({ ip, prefix }: { ip: string; prefix: number }) {
  const { colors } = useTheme();
  const [net, host] = [colors.topics[0], colors.topics[3]];
  const key = (c: string, label: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: c }} />
      <Txt variant="footnote" weight="600">
        {label}
      </Txt>
    </View>
  );
  return (
    <Animated.View entering={FadeInDown} style={{ gap: 6 }} accessible accessibilityLabel={`${prefix} network bits and ${32 - prefix} host bits.`}>
      {bitRows(ip, prefix).map((r, o) => (
        <View key={o} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Txt variant="headline" maxFontSizeMultiplier={1.1} style={{ width: 42, fontVariant: ['tabular-nums'] }}>
            {r.octet}
          </Txt>
          {r.bits.map((b, i) => {
            const c = b.network ? net : host;
            return (
              <View key={i} style={{ flex: 1, height: 28, borderRadius: 6, borderWidth: 2, borderColor: c, backgroundColor: b.on ? c : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <Txt variant="caption" weight="700" maxFontSizeMultiplier={1.1} color={b.on ? inkOn(c) : colors.text}>
                  {b.on ? 1 : 0}
                </Txt>
              </View>
            );
          })}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: space.md, marginTop: 4 }}>
        {key(net, `${prefix} network bits`)}
        {key(host, `${32 - prefix} host bits`)}
      </View>
    </Animated.View>
  );
}

/** The interesting octet cut into blocks, with this address's block lit up. */
export function BlockRuler({ ip, prefix }: { ip: string; prefix: number }) {
  const { colors } = useTheme();
  const v = blockView(ip, prefix);
  const info = subnetInfo(ip, prefix);
  // Show up to eight blocks around the right one; more than that is just noise.
  const shown = Math.min(8, v.count);
  const first = Math.max(0, Math.min(v.count - shown, v.index - Math.floor(shown / 2)));
  const small = v.size === 1;
  return (
    <View style={{ gap: space.sm }} accessible accessibilityLabel={`Blocks of ${v.size} in octet ${v.octet}. ${v.value} is in the block from ${v.start} to ${v.end}. Network ${info.network}, broadcast ${info.broadcast}.`}>
      <Txt variant="headline">
        {small ? `Octet ${v.octet} is all network` : `Octet ${v.octet} goes up in blocks of ${v.size}`}
      </Txt>
      <View style={{ flexDirection: 'row', gap: 3, alignItems: 'flex-end' }}>
        {Array.from({ length: shown }, (_, i) => {
          const n = first + i;
          const here = n === v.index;
          return (
            <View key={n} style={{ flex: here ? 1.7 : 1, gap: 3 }}>
              <Animated.View entering={here ? ZoomIn.delay(200).springify() : undefined} style={{ height: here ? 48 : 30, borderRadius: 7, backgroundColor: here ? colors.cta : colors.surfaceMuted, borderWidth: 2, borderColor: here ? colors.onCta : colors.border, alignItems: 'center', justifyContent: 'center' }}>
                {here && (
                  <Txt variant="headline" weight="800" color={colors.onCta} maxFontSizeMultiplier={1.1}>
                    {v.value}
                  </Txt>
                )}
              </Animated.View>
              <Txt variant="caption" weight={here ? '800' : '400'} tone={here ? 'primary' : 'secondary'} maxFontSizeMultiplier={1} style={{ fontVariant: ['tabular-nums'] }}>
                {n * v.size}
              </Txt>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', borderRadius: radius.md, overflow: 'hidden', borderWidth: 2, borderColor: colors.border }}>
        {[
          ['Network', info.network],
          ['Broadcast', info.broadcast],
        ].map(([label, value], i) => (
          <View key={label} style={{ flex: 1, padding: space.xs, borderLeftWidth: i ? 2 : 0, borderLeftColor: colors.border }}>
            <Txt variant="caption" tone="secondary">
              {label}
            </Txt>
            <Txt variant="subhead" weight="700" selectable numberOfLines={1} adjustsFontSizeToFit>
              {value}
            </Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

/** The whole range as one bar, carved up to scale. */
export function VlsmBar({ problem }: { problem: VlsmProblem }) {
  const { colors } = useTheme();
  const parts = problem.solution.map((s, i) => ({ ...s, size: 2 ** (32 - s.prefix), color: colors.topics[i % colors.topics.length] }));
  const free = 2 ** (32 - problem.basePrefix) - parts.reduce((n, p) => n + p.size, 0);
  return (
    <View style={{ gap: space.sm }} accessible accessibilityLabel={`${parts.map((p) => `${p.name}: ${p.size} addresses from ${p.network}`).join('. ')}. ${free} left over.`}>
      <View style={{ flexDirection: 'row', height: 40, borderRadius: 8, overflow: 'hidden', borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surfaceMuted }}>
        {parts.map((p) => (
          <View key={p.name} style={{ flex: p.size, minWidth: 6, backgroundColor: p.color, borderRightWidth: 2, borderRightColor: colors.surface }} />
        ))}
        {free > 0 && <View style={{ flex: free }} />}
      </View>
      {parts.map((p) => (
        <View key={p.name} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: p.color }} />
          <Txt variant="footnote" weight="700" style={{ flex: 1 }}>
            {p.name}
          </Txt>
          <Txt variant="footnote" style={{ fontVariant: ['tabular-nums'] }}>
            {p.network}/{p.prefix}
          </Txt>
        </View>
      ))}
      <Txt variant="footnote" tone="secondary">
        {free ? `${free} addresses left over` : 'Nothing left over'}
      </Txt>
    </View>
  );
}
