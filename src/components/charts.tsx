// Lightweight SVG charts (react-native-svg ships with Expo Go, so no extra native code).

import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../hooks/useTheme';
import { Txt } from './legacy';

export function ProgressRing({
  value,
  size = 72,
  stroke = 8,
  color,
  label,
  sublabel,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}) {
  const { colors } = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <View
      accessible
      accessibilityLabel={`${sublabel ?? ''} ${Math.round(v * 100)} percent`}
      style={{ alignItems: 'center', gap: 4, width: size + 16 }}
    >
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.cardAlt} strokeWidth={stroke} fill="none" />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color ?? colors.accent}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - v)}
            // start at 12 o'clock instead of 3 o'clock
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        <Txt variant="label">{label ?? `${Math.round(v * 100)}%`}</Txt>
      </View>
      {sublabel ? (
        <Txt variant="caption" muted center numberOfLines={2}>
          {sublabel}
        </Txt>
      ) : null}
    </View>
  );
}

/** Simple line chart for 0-100 values. */
export function LineChart({ points, height = 160 }: { points: { label: string; value: number }[]; height?: number }) {
  const { colors } = useTheme();
  const [width, setWidth] = React.useState(0);
  const pad = { l: 30, r: 10, t: 10, b: 22 };
  const w = Math.max(0, width - pad.l - pad.r);
  const h = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (points.length <= 1 ? w / 2 : (i / (points.length - 1)) * w);
  const y = (v: number) => pad.t + h - (v / 100) * h;
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p.value)}`).join(' ');
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`Accuracy chart. ${points.map((p) => `${p.label}: ${p.value}%`).join(', ')}`}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          {[0, 50, 100].map((g) => (
            <React.Fragment key={g}>
              <Line x1={pad.l} x2={width - pad.r} y1={y(g)} y2={y(g)} stroke={colors.border} strokeDasharray="4 4" />
              <SvgText x={4} y={y(g) + 4} fontSize={10} fill={colors.textMuted}>
                {g}%
              </SvgText>
            </React.Fragment>
          ))}
          <Path d={d} stroke={colors.accent} strokeWidth={3} fill="none" strokeLinejoin="round" />
          {points.map((p, i) => (
            <Circle key={i} cx={x(i)} cy={y(p.value)} r={4} fill={colors.accent} />
          ))}
          {points.length > 0 && (
            <>
              <SvgText x={x(0)} y={height - 6} fontSize={10} fill={colors.textMuted} textAnchor="start">
                {points[0].label}
              </SvgText>
              {points.length > 1 && (
                <SvgText x={x(points.length - 1)} y={height - 6} fontSize={10} fill={colors.textMuted} textAnchor="end">
                  {points[points.length - 1].label}
                </SvgText>
              )}
            </>
          )}
        </Svg>
      )}
    </View>
  );
}
