// Single-series line chart for 0-100% values.
// Marks follow the dataviz spec: 2px line, 8px markers with a surface ring,
// recessive dashed grid, no legend (the title names the series), and a touch
// layer: tap or drag to see a crosshair and tooltip for the nearest day.

import React, { useState } from 'react';
import { GestureResponderEvent, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { useHaptics } from '../../hooks/useHaptics';
import { radius, space, SVG_FONT, useTheme } from '../../theme';
import { Txt } from './Text';

export interface Point {
  label: string;
  value: number;
  /** Extra tooltip detail, e.g. "12 answers". */
  detail?: string;
}

export function LineChart({ points, height = 170, title }: { points: Point[]; height?: number; title: string }) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const pad = { l: 34, r: 12, t: 12, b: 24 };
  const w = Math.max(0, width - pad.l - pad.r);
  const h = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (points.length <= 1 ? w / 2 : (i / (points.length - 1)) * w);
  const y = (v: number) => pad.t + h - (Math.max(0, Math.min(100, v)) / 100) * h;
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p.value)}`).join(' ');

  const pick = (e: GestureResponderEvent) => {
    if (points.length === 0 || w <= 0) return;
    const rel = (e.nativeEvent.locationX - pad.l) / Math.max(1, w);
    const i = Math.max(0, Math.min(points.length - 1, Math.round(rel * (points.length - 1))));
    if (i !== active) haptics.select();
    setActive(i);
  };

  const a = active !== null ? points[active] : null;
  // Screen readers get the whole series as a readable table.
  const table = points.map((p) => `${p.label}: ${p.value}%${p.detail ? `, ${p.detail}` : ''}`).join('. ');

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${title}. ${table}`}>
      <View style={{ minHeight: 22, flexDirection: 'row', alignItems: 'center' }}>
        {a ? (
          <View style={{ backgroundColor: colors.surfaceMuted, borderRadius: radius.sm, paddingHorizontal: space.xs, paddingVertical: 2 }}>
            <Txt variant="footnote" weight="600">
              {a.label} · {a.value}%{a.detail ? ` · ${a.detail}` : ''}
            </Txt>
          </View>
        ) : (
          <Txt variant="footnote" tone="secondary">
            Tap the chart for details
          </Txt>
        )}
      </View>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={pick}
        onResponderMove={pick}
        // Let the page's ScrollView take over vertical drags.
        onResponderTerminationRequest={() => true}
        style={{ height }}
      >
        {width > 0 && (
          <Svg width={width} height={height}>
            {[0, 50, 100].map((g) => (
              <React.Fragment key={g}>
                <Line x1={pad.l} x2={width - pad.r} y1={y(g)} y2={y(g)} stroke={colors.border} strokeDasharray="3 4" strokeWidth={1} />
                <SvgText x={pad.l - 6} y={y(g) + 4} fontSize={11} fontFamily={SVG_FONT} fill={colors.textSecondary} textAnchor="end">
                  {g}%
                </SvgText>
              </React.Fragment>
            ))}
            {active !== null && <Line x1={x(active)} x2={x(active)} y1={pad.t} y2={pad.t + h} stroke={colors.textTertiary} strokeWidth={1} />}
            <Path d={d} stroke={colors.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            {points.map((p, i) => (
              <Circle key={i} cx={x(i)} cy={y(p.value)} r={i === active ? 6 : 4} fill={colors.accent} stroke={colors.surface} strokeWidth={2} />
            ))}
            {points.length > 0 && (
              <>
                <SvgText x={x(0)} y={height - 6} fontSize={11} fontFamily={SVG_FONT} fill={colors.textSecondary} textAnchor="start">
                  {points[0].label}
                </SvgText>
                {points.length > 1 && (
                  <SvgText x={x(points.length - 1)} y={height - 6} fontSize={11} fontFamily={SVG_FONT} fill={colors.textSecondary} textAnchor="end">
                    {points[points.length - 1].label}
                  </SvgText>
                )}
              </>
            )}
          </Svg>
        )}
      </View>
    </View>
  );
}
