// Draws a lab's network diagram from node positions (0-100 grid).

import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { Lab, NodeKind } from '../data/labs';
import { nodeFor } from '../lib/labView';
import { SVG_FONT } from '../theme';
import { Pressy } from './ui';

/** Device drawings, centered on 0,0. */
function Device({ kind, x, y }: { kind: NodeKind; x: number; y: number }) {
  const blue = '#0077C8';
  const deep = '#00558F';
  const white = '#FFFFFF';
  return (
    <G x={x} y={y}>
      {kind === 'router' && (
        <>
          <Path d="M-23 -3V6C-23 12 -13 17 0 17S23 12 23 6V-3Z" fill={deep} />
          <Ellipse cx={0} cy={-3} rx={23} ry={11} fill={blue} />
          <Path d="M-14 -3H-4M-10 -6L-14 -3L-10 0M14 -3H4M10 -6L14 -3L10 0M0 -11V-6M-3 -8L0 -11L3 -8M0 5V0M-3 2L0 5L3 2" stroke={white} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'switch' && (
        <>
          <Rect x={-25} y={-13} width={50} height={28} rx={4} fill={deep} />
          <Rect x={-25} y={-13} width={50} height={23} rx={4} fill={blue} />
          <Path d="M-15 -6H6M2 -9.500L6 -6L2 -2.500M15 3H-6M-2 -0.500L-6 3L-2 6.500" stroke={white} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'pc' && (
        <>
          <Path d="M-5 8H5L7 16H-7Z" fill="#8590A6" />
          <Rect x={-20} y={-16} width={40} height={26} rx={4} fill="#4A5670" />
          <Rect x={-16} y={-12} width={32} height={18} rx={2} fill="#BFE3FF" />
        </>
      )}
      {kind === 'server' && (
        <>
          <Rect x={-14} y={-18} width={28} height={36} rx={4} fill="#4A5670" />
          {[-13, -3, 7].map((r) => (
            <Rect key={r} x={-10} y={r} width={20} height={7} rx={1.5} fill="#D3D8E0" />
          ))}
          <Path d="M5 -9.500H7M5 0.500H7M5 10.500H7" stroke="#0FA958" strokeWidth={3} strokeLinecap="round" />
        </>
      )}
      {kind === 'cloud' && <Path d="M-15 13A10 10 0 0 1 -17 -6A13 13 0 0 1 7 -12A11 11 0 0 1 17 -4A8.500 8.500 0 0 1 16 13Z" fill="#7CC4F2" />}
    </G>
  );
}

const PAPER = '#0C2B4B';
const INK = '#FFFFFF';
const FAINT = '#BCD3EA';
const DOWN = '#FFCC1F';
const UP = '#4FE09B';

/** A packet shuttling along a working link. */
function Packet({ a, b, delay }: { a: { x: number; y: number }; b: { x: number; y: number }; delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, true)));
    return () => cancelAnimation(t);
  }, [delay, t]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: a.x + (b.x - a.x) * t.get() - 6 }, { translateY: a.y + (b.y - a.y) * t.get() - 6 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: 12, height: 12, borderRadius: 4, backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: '#0FA958' }, style]} />;
}

export function Topology({
  topology,
  height: fixed,
  up = false,
  bare = false,
  devices = [],
  active,
  onPick,
}: {
  topology: Lab['topology'];
  height?: number;
  /** Every task done: links go green and traffic flows. */
  up?: boolean;
  /** Thumbnail: no text, no motion. */
  bare?: boolean;
  /** Devices with a console, which can be tapped. */
  devices?: string[];
  active?: string;
  onPick?: (device: string) => void;
}) {
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  // Stretch the layout to fill the frame; one row of devices sits in the middle.
  const spread = (axis: 'x' | 'y', v: number) => {
    const all = topology.nodes.map((n) => n[axis]);
    const [lo, hi] = [Math.min(...all), Math.max(...all)];
    return hi === lo ? 0.5 : (v - lo) / (hi - lo);
  };
  const oneRow = topology.nodes.every((n) => n.y === topology.nodes[0].y);
  const height = fixed ?? (oneRow ? 160 : 290);
  const pos = (id: string) => {
    const n = topology.nodes.find((x) => x.id === id)!;
    const [side, top, bottom] = bare ? [34, 22, 22] : [50, oneRow ? 60 : 36, oneRow ? 60 : 72];
    return { x: side + spread('x', n.x) * (width - side * 2), y: top + spread('y', n.y) * (height - top - bottom) };
  };
  const desc = `Network diagram: ${topology.links
    .map((l) => `${topology.nodes.find((n) => n.id === l.a)?.label} to ${topology.nodes.find((n) => n.id === l.b)?.label}${l.label ? ` (${l.label})` : ''}`)
    .join('; ')}${up ? '. All links are up.' : ''}`;
  const line = up ? UP : DOWN;
  const size = bare ? 0.62 : 1;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height, backgroundColor: PAPER, borderRadius: bare ? 10 : 14, overflow: 'hidden' }}>
      {width > 0 && (
        <>
          <View accessible accessibilityRole="image" accessibilityLabel={desc}>
            <Svg width={width} height={height}>
              {/* Blueprint grid */}
              {Array.from({ length: Math.ceil(width / 22) }, (_, i) => (
                <Line key={`v${i}`} x1={i * 22} y1={0} x2={i * 22} y2={height} stroke={INK} strokeOpacity={0.07} />
              ))}
              {Array.from({ length: Math.ceil(height / 22) }, (_, i) => (
                <Line key={`h${i}`} x1={0} y1={i * 22} x2={width} y2={i * 22} stroke={INK} strokeOpacity={0.07} />
              ))}
              {topology.links.map((l, i) => {
                const [a, b] = [pos(l.a), pos(l.b)];
                return <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={line} strokeWidth={bare ? 3 : 4} strokeDasharray={up ? undefined : '7 6'} />;
              })}
            </Svg>
          </View>
          {up && !reduce && !bare && topology.links.map((l, i) => <Packet key={i} a={pos(l.a)} b={pos(l.b)} delay={i * 260} />)}
          <View pointerEvents="none" style={{ position: 'absolute' }}>
            <Svg width={width} height={height}>
              {topology.nodes.map((n, i) => {
                const p = pos(n.id);
                // Four across is tight: every other note drops a line so they don't run together.
                const crowded = topology.nodes.filter((o) => o.y === n.y).length > 3;
                const drop = crowded && i % 2 ? 14 : 0;
                const isActive = !!active && nodeFor(topology, active)?.id === n.id;
                return (
                  <React.Fragment key={n.id}>
                    <Rect x={p.x - 29 * size} y={p.y - 23 * size} width={58 * size} height={46 * size} rx={8} fill={PAPER} stroke={isActive ? DOWN : 'none'} strokeWidth={3} />
                    <G transform={`translate(${p.x} ${p.y}) scale(${size})`}>
                      <Device kind={n.kind} x={0} y={0} />
                    </G>
                    {!bare && <Rect x={p.x - 30} y={p.y + 25} width={60} height={18} rx={4} fill={PAPER} />}
                    {!bare && n.note && <Rect x={p.x - 40} y={p.y + 43 + drop} width={80} height={14} rx={4} fill={PAPER} />}
                    {!bare && (
                      <SvgText x={p.x} y={p.y + 38} fontSize={13} fill={INK} textAnchor="middle" fontFamily={SVG_FONT}>
                        {n.label}
                      </SvgText>
                    )}
                    {!bare && n.note && (
                      <SvgText x={p.x} y={p.y + 53 + drop} fontSize={11} fill={FAINT} textAnchor="middle" fontFamily={SVG_FONT}>
                        {n.note}
                      </SvgText>
                    )}
                  </React.Fragment>
                );
              })}
              {/* Link labels go on last: beside upright links, above flat ones so the devices don't cover them. */}
              {!bare &&
                topology.links.map((l, i) => {
                  const [a, b] = [pos(l.a), pos(l.b)];
                  const steep = Math.abs(b.x - a.x) < Math.abs(b.y - a.y);
                  // Long labels don't fit beside a steep link unless it's straight up.
                  const upright = steep && (a.x === b.x || (l.label?.length ?? 0) < 9);
                  const flat = a.y === b.y;
                  const crowded = topology.nodes.length > 3;
                  // Slanted links: the label sits on the outer side, clear of both devices.
                  const lean = Math.sign(b.x - a.x) || 0;
                  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
                  // A link along the top edge has no room above, so its label sits right on the line.
                  const raised = 32 + (crowded && i % 2 ? 15 : 0);
                  const lift = (y: number) => (y - raised < 12 ? y - 10 : y - raised);
                  const at = flat
                    ? { x: mid.x, y: lift(mid.y), anchor: 'middle' as const }
                    : upright
                      ? { x: mid.x + (lean < 0 ? -12 : lean > 0 ? 12 : 36), y: mid.y + 4, anchor: lean < 0 ? ('end' as const) : ('start' as const) }
                      : { x: mid.x - 10, y: mid.y + (b.y > a.y ? 26 : -8), anchor: 'end' as const };
                  return l.label ? (
                    <SvgText key={i} x={at.x} y={at.y} fontSize={11} fill={FAINT} textAnchor={at.anchor} fontFamily={SVG_FONT}>
                      {l.label}
                    </SvgText>
                  ) : null;
                })}
            </Svg>
          </View>
          {onPick &&
            devices.map((d) => {
              const n = nodeFor(topology, d);
              if (!n) return null;
              const p = pos(n.id);
              return (
                <Pressy
                  key={d}
                  onPress={() => onPick(d)}
                  hitSlop={4}
                  accessibilityLabel={`Type on ${d}`}
                  accessibilityState={{ selected: d === active }}
                  style={{ position: 'absolute', left: p.x - 32, top: p.y - 26, width: 64, height: 68 }}
                />
              );
            })}
        </>
      )}
    </View>
  );
}
