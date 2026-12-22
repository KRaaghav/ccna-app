// The exam as a transit map. Lines open their section, the marked stop opens
// the next topic, and a small train runs toward it.

import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { SECTIONS, StudyTopic, topicsForSection } from '../data/blueprint';
import { useHaptics } from '../hooks/useHaptics';
import { LINES, MAP_H, MAP_W, nearestLine, pathOf, Pt, stopDistances, stops, TERMINUS, track } from '../lib/lineMap';
import { topicColor, useTheme } from '../theme';
import { Pressy, Txt } from './ui';

/** Short enough to sit on the map without touching another line. */
const SHORT: Record<number, string> = { 5: 'Security', 6: 'Automation' };

function Train({ points, scale, color }: { points: Pt[]; scale: number; color: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(0);
    t.set(withDelay(500, withRepeat(withSequence(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.cubic) }), withTiming(1, { duration: 400 }), withTiming(0, { duration: 0 }), withTiming(0, { duration: 200 })), -1)));
    return () => cancelAnimation(t);
  }, [points, t]);
  const at = points.map((_, i) => i / (points.length - 1));
  const xs = points.map((p) => p.x * scale - 9);
  const ys = points.map((p) => p.y * scale - 9);
  const style = useAnimatedStyle(() => {
    const v = t.get();
    return {
      opacity: interpolate(v, [0, 0.01, 0.99, 1], [0, 1, 1, 0]),
      transform: [{ translateX: interpolate(v, at, xs) }, { translateY: interpolate(v, at, ys) }],
    };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: 18, height: 18, borderRadius: 6, backgroundColor: '#FFCC1F', borderWidth: 3, borderColor: color }, style]} />;
}

function Pulse({ x, y, color }: { x: number; y: number; color: string }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!reduce) t.set(withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1));
    return () => cancelAnimation(t);
  }, [reduce, t]);
  const style = useAnimatedStyle(() => ({ opacity: reduce ? 0 : 0.5 * (1 - t.get()), transform: [{ scale: 0.6 + t.get() }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - 26, top: y - 26, width: 52, height: 52, borderRadius: 26, backgroundColor: color }, style]} />;
}

export function LineMap({
  passed,
  next,
  onSection,
  onTopic,
  onExam,
}: {
  passed: (topicId: string) => boolean;
  next?: StudyTopic;
  onSection: (id: number) => void;
  onTopic: (id: string) => void;
  onExam: () => void;
}) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const s = width / MAP_W;
  const open = (id: number) => {
    haptics.select();
    onSection(id);
  };

  const nextTopics = next ? topicsForSection(next.section) : [];
  const nextIndex = nextTopics.findIndex((t) => t.id === next?.id);
  const nextAt = next && nextIndex >= 0 ? stops(next.section, nextTopics.length)[nextIndex] : null;
  // Recomputed only when the next stop changes, so the train doesn't restart on every render.
  const route = React.useMemo(
    () => (next && nextIndex > 0 ? track(next.section, stopDistances(next.section, nextTopics.length)[nextIndex]) : null),
    [next, nextIndex, nextTopics.length],
  );

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ aspectRatio: MAP_W / MAP_H }}>
      {width > 0 && (
        <>
          <Svg width={width} height={MAP_H * s} viewBox={`0 0 ${MAP_W} ${MAP_H}`} style={{ position: 'absolute' }}>
            {SECTIONS.map((sec) => (
              <Path key={sec.id} d={pathOf(LINES[sec.id].points)} stroke={topicColor(colors, sec.id)} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" fill="none" />
            ))}
            {SECTIONS.flatMap((sec) => {
              const topics = topicsForSection(sec.id);
              return stops(sec.id, topics.length).map((p, i) => {
                const done = passed(topics[i].id);
                return <Circle key={topics[i].id} cx={p.x} cy={p.y} r={6} fill={done ? colors.text : colors.background} stroke={done ? colors.background : colors.text} strokeWidth={2.2} />;
              });
            })}
            <Rect x={TERMINUS.x} y={TERMINUS.y} width={TERMINUS.w} height={TERMINUS.h} rx={12} fill={colors.cta} stroke={colors.text} strokeWidth={4} />
          </Svg>

          {/* Tapping near any line opens it. Screen readers use the labels below instead. */}
          <Pressable
            importantForAccessibility="no"
            accessibilityElementsHidden
            tabIndex={-1}
            style={{ position: 'absolute', inset: 0 }}
            onPress={(e) => {
              // Browsers report offsetX/Y on a click instead of locationX/Y.
              const n = e.nativeEvent as typeof e.nativeEvent & { offsetX?: number; offsetY?: number };
              const hit = nearestLine({ x: (n.locationX ?? n.offsetX ?? NaN) / s, y: (n.locationY ?? n.offsetY ?? NaN) / s }, 20);
              if (hit) open(hit);
            }}
          />

          {SECTIONS.map((sec) => {
            const { x, y, align } = LINES[sec.id].label;
            const topics = topicsForSection(sec.id);
            const done = topics.filter((t) => passed(t.id)).length;
            return (
              <Pressable
                key={sec.id}
                onPress={() => open(sec.id)}
                accessibilityRole="button"
                accessibilityLabel={`${sec.title} line. ${done} of ${topics.length} stops passed.`}
                hitSlop={{ top: 14, bottom: 10, left: 10, right: 10 }}
                style={[{ position: 'absolute', top: y * s - 11 }, align === 'left' ? { left: x * s } : { right: (MAP_W - x) * s }]}
              >
                <Txt variant="footnote" weight="700" color={colors.topicsInk[sec.id - 1]} maxFontSizeMultiplier={1.2} style={{ fontSize: Math.min(15, 14 * s) }}>
                  {SHORT[sec.id] ?? sec.title}
                </Txt>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => {
              haptics.select();
              onExam();
            }}
            accessibilityRole="button"
            accessibilityLabel="Exam day. Opens your study plan."
            style={{ position: 'absolute', left: (TERMINUS.x - 20) * s, width: (TERMINUS.w + 40) * s, top: TERMINUS.y * s, height: 58 * s, justifyContent: 'flex-end' }}
          >
            <Txt variant="headline" weight="800" center maxFontSizeMultiplier={1.2}>
              Exam day
            </Txt>
          </Pressable>

          {next && nextAt && (
            <>
              {route && !reduce && <Train points={route} scale={s} color={colors.text} />}
              <Pulse x={nextAt.x * s} y={nextAt.y * s} color={topicColor(colors, next.section)} />
              <Pressy
                onPress={() => onTopic(next.id)}
                haptic="light"
                pressScale={0.85}
                accessibilityLabel={`Next stop: ${next.title}`}
                style={{ position: 'absolute', left: nextAt.x * s - 22, top: nextAt.y * s - 22, width: 44, height: 44, alignItems: 'center' }}
              >
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 23, height: 23, borderRadius: 12, backgroundColor: topicColor(colors, next.section), borderWidth: 5, borderColor: colors.background }} />
                </View>
              </Pressy>
            </>
          )}
        </>
      )}
    </View>
  );
}
