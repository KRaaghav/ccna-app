// The view from the Quiet car: a night sky, a moon, and three layers of land
// sliding past at different speeds. With reduced motion on, it stands still.

import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { hills, pines, scatter } from '../../lib/scenery';

/** The Quiet car has its own palette, in light and dark mode. */
export const QUIET = { night: '#0B1026', car: '#17142E', wall: '#231E42', mist: '#E8ECFF', warm: '#FFD8A8' };

const STARS = scatter(46, 21);

function Strip({ w, h, seconds, children }: { w: number; h: number; seconds: number; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const x = useSharedValue(0);
  useEffect(() => {
    x.set(0);
    if (!reduce) x.set(withRepeat(withTiming(-w, { duration: seconds * 1000, easing: Easing.linear }), -1));
    return () => cancelAnimation(x);
  }, [reduce, seconds, w, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, bottom: 0, flexDirection: 'row', width: w * 2 + 2, height: h }, style]}>
      {/* The first copy is a pixel wider, so no gap shows where they meet. */}
      {[0, 1].map((i) => (
        <Svg key={i} width={w + 1} height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ marginRight: -1 }}>
          {children}
        </Svg>
      ))}
    </Animated.View>
  );
}

function Twinkle({ half, w, h, from }: { half: 0 | 1; w: number; h: number; from: number }) {
  const reduce = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!reduce) o.set(withRepeat(withTiming(0.35, { duration: half ? 3400 : 2300, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(o);
  }, [half, o, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: o.get() }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width={w} height={h}>
        {STARS.filter((_, i) => i % 2 === half && STARS[i][0] >= from).map(([x, y, r]) => (
          <Circle key={x} cx={x * w} cy={y * h * 0.6} r={0.7 + r * 1.3} fill="#FFFFFF" />
        ))}
      </Svg>
    </Animated.View>
  );
}

export function NightScene({ moon = true, dim = 0, starsFrom = 0 }: { moon?: boolean; /** Keeps stars out of the left part (0 to 1), where there's text. */ starsFrom?: number; /** Darkens the view so text on top is easy to read. */ dim?: number }) {
  const window = useWindowDimensions();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const { w: vw, h } = size;
  const w = Math.max(900, window.width);
  const land = Math.min(h * 0.55, 300);
  const art = useMemo(
    () => ({
      far: hills(w, land, land * 0.34, [[2, land * 0.13], [5, land * 0.06]], 1),
      mid: hills(w, land, land * 0.6, [[3, land * 0.07], [7, land * 0.025]], 3),
      trees: pines(w, land * 0.93, Math.round(w / 62), 5),
      homes: scatter(Math.round(w / 110), 9),
    }),
    [w, land],
  );
  return (
    <View
      style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: QUIET.night }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setSize({ w: Math.ceil(e.nativeEvent.layout.width), h: Math.ceil(e.nativeEvent.layout.height) })}
    >
      {h > 0 && (
        <>
          <Svg width={vw} height={h} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="quiet-sky" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#0B1026" />
                <Stop offset="0.55" stopColor="#25306E" />
                <Stop offset="1" stopColor="#7A5A94" />
              </LinearGradient>
            </Defs>
            <Rect width={vw} height={h} fill="url(#quiet-sky)" />
          </Svg>
          <Twinkle half={0} w={vw} h={h} from={starsFrom} />
          <Twinkle half={1} w={vw} h={h} from={starsFrom} />
          {moon && (
            <Svg width={180} height={180} viewBox="0 0 180 180" style={{ position: 'absolute', top: Math.max(-30, h * 0.2 - 90), right: Math.max(-24, vw * 0.22 - 90) }}>
              <Circle cx={90} cy={90} r={86} fill={QUIET.warm} opacity={0.05} />
              <Circle cx={90} cy={90} r={58} fill={QUIET.warm} opacity={0.08} />
              <Circle cx={90} cy={90} r={34} fill="#FFF1DA" />
              <Circle cx={80} cy={82} r={6} fill="#F0DDBE" />
              <Circle cx={100} cy={98} r={8} fill="#F0DDBE" />
              <Circle cx={98} cy={76} r={3.5} fill="#F0DDBE" />
            </Svg>
          )}
          <Strip w={w} h={land} seconds={150}>
            <Path d={art.far} fill="#2A2F66" />
          </Strip>
          <Strip w={w} h={land} seconds={70}>
            <Path d={art.mid} fill="#191E4A" />
            {art.homes.map(([x, y]) => (
              <Rect key={x} x={12 + x * (w - 24)} y={land * (0.74 + y * 0.08)} width={4} height={5} rx={1} fill={QUIET.warm} opacity={0.85} />
            ))}
          </Strip>
          <Strip w={w} h={land} seconds={26}>
            <Path d={art.trees} fill="#0A0E24" />
            <Rect x={0} y={land * 0.92} width={w} height={land * 0.08 + 2} fill="#0A0E24" />
          </Strip>
          {dim > 0 && <View style={[StyleSheet.absoluteFill, { backgroundColor: QUIET.night, opacity: dim }]} />}
        </>
      )}
    </View>
  );
}
