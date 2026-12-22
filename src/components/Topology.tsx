// Draws a lab's network diagram from node positions (0-100 grid).

import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { Lab, NodeKind } from '../data/labs';
import { SVG_FONT, useTheme } from '../theme';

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

export function Topology({ topology, height = 260 }: { topology: Lab['topology']; height?: number }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const pos = (id: string) => {
    const n = topology.nodes.find((x) => x.id === id)!;
    return { x: (n.x / 100) * (width - 80) + 40, y: (n.y / 100) * (height - 60) + 26 };
  };
  const desc = `Network diagram: ${topology.links
    .map((l) => `${topology.nodes.find((n) => n.id === l.a)?.label} to ${topology.nodes.find((n) => n.id === l.b)?.label}${l.label ? ` (${l.label})` : ''}`)
    .join('; ')}`;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityLabel={desc} style={{ height }}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {topology.links.map((l, i) => {
            const [a, b] = [pos(l.a), pos(l.b)];
            return <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colors.accent} strokeWidth={4} />;
          })}
          {topology.nodes.map((n, i) => {
            const p = pos(n.id);
            // Four across is tight: every other note drops a line so they don't run together.
            const crowded = topology.nodes.filter((o) => o.y === n.y).length > 3;
            const drop = crowded && i % 2 ? 14 : 0;
            return (
              <React.Fragment key={n.id}>
                <Rect x={p.x - 28} y={p.y - 22} width={56} height={44} fill={colors.surface} />
                <Device kind={n.kind} x={p.x} y={p.y} />
                <SvgText x={p.x} y={p.y + 34} fontSize={12} fill={colors.text} textAnchor="middle" fontFamily={SVG_FONT}>
                  {n.label}
                </SvgText>
                {n.note && (
                  <SvgText x={p.x} y={p.y + 48 + drop} fontSize={11} fill={colors.textSecondary} textAnchor="middle" fontFamily={SVG_FONT}>
                    {n.note}
                  </SvgText>
                )}
              </React.Fragment>
            );
          })}
          {/* Link labels go on last: beside upright links, above flat ones so the devices don't cover them. */}
          {topology.links.map((l, i) => {
            const [a, b] = [pos(l.a), pos(l.b)];
            const upright = Math.abs(b.x - a.x) < Math.abs(b.y - a.y);
            const flat = a.y === b.y;
            const crowded = topology.nodes.length > 3;
            return l.label ? (
              <SvgText key={i} x={(a.x + b.x) / 2 + (upright ? 34 : 0)} y={(a.y + b.y) / 2 + (upright ? 4 : flat ? -30 - (crowded && i % 2 ? 15 : 0) : -8)} fontSize={11} fill={colors.textSecondary} textAnchor={upright ? 'start' : 'middle'} fontFamily={SVG_FONT}>
                {l.label}
              </SvgText>
            ) : null;
          })}
        </Svg>
      )}
    </View>
  );
}
