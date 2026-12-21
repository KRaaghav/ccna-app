// Draws a lab's network diagram from node positions (0-100 grid).

import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import type { Lab, NodeKind } from '../data/labs';
import { SVG_FONT, useTheme } from '../theme';

const ICON: Record<NodeKind, string> = { router: '🔁', switch: '🔀', pc: '💻', server: '🗄️', cloud: '☁️' };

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
            const a = pos(l.a);
            const b = pos(l.b);
            return (
              <React.Fragment key={i}>
                <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colors.accent} strokeWidth={2.5} />
                {l.label && (
                  // Vertical-ish links get their label beside the line, so it never covers a node's name.
                  <SvgText
                    x={(a.x + b.x) / 2 + (Math.abs(b.x - a.x) < Math.abs(b.y - a.y) ? 30 : 0)}
                    y={(a.y + b.y) / 2 + (Math.abs(b.x - a.x) < Math.abs(b.y - a.y) ? 4 : -6)}
                    fontSize={10}
                    fill={colors.textSecondary}
                    textAnchor={Math.abs(b.x - a.x) < Math.abs(b.y - a.y) ? 'start' : 'middle'}
                    fontWeight="600"
                    fontFamily={SVG_FONT}
                  >
                    {l.label}
                  </SvgText>
                )}
              </React.Fragment>
            );
          })}
          {topology.nodes.map((n) => {
            const p = pos(n.id);
            return (
              <React.Fragment key={n.id}>
                <Rect x={p.x - 24} y={p.y - 20} width={48} height={40} rx={12} fill={colors.surface} stroke={colors.border} strokeWidth={1.5} />
                <SvgText x={p.x} y={p.y + 7} fontSize={20} textAnchor="middle">
                  {ICON[n.kind]}
                </SvgText>
                <SvgText x={p.x} y={p.y + 34} fontSize={12} fill={colors.text} textAnchor="middle" fontWeight="700" fontFamily={SVG_FONT}>
                  {n.label}
                </SvgText>
                {n.note && (
                  <SvgText x={p.x} y={p.y + 47} fontSize={10} fill={colors.textSecondary} textAnchor="middle" fontFamily={SVG_FONT}>
                    {n.note}
                  </SvgText>
                )}
              </React.Fragment>
            );
          })}
        </Svg>
      )}
    </View>
  );
}
