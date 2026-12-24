// Equipment rack for the Labs tab. Every unit is a faceplate screwed to the
// rails; finished labs have a green link light and a patched cable.

import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { GUTTER, shade, space, useTheme } from '../theme';
import { Pressy, Txt } from './ui';

const UNIT = 66;
const GAP = 6;
const CABLES = ['#3E8BFF', '#FF6B3D', '#18B27A', '#A66BE0', '#FFCC1F'];

function Screws() {
  const { colors } = useTheme();
  const dot = { position: 'absolute' as const, width: 8, height: 8, borderRadius: 4, backgroundColor: shade(colors.plate, 0.28) };
  return (
    <>
      <View style={[dot, { left: 6, top: 7 }]} />
      <View style={[dot, { left: 6, bottom: 7 }]} />
      <View style={[dot, { right: 6, top: 7 }]} />
      <View style={[dot, { right: 6, bottom: 7 }]} />
    </>
  );
}

export function Unit({ children, color, height }: { children: React.ReactNode; color?: string; height?: number }) {
  const { colors } = useTheme();
  const c = color ?? colors.plate;
  return (
    <View style={{ height, backgroundColor: c, borderRadius: 5, borderBottomWidth: 5, borderBottomColor: shade(c, 0.35), paddingHorizontal: 22, justifyContent: 'center' }}>
      {children}
      <Screws />
    </View>
  );
}

/** Rails down both sides, with the units bolted between them. */
export function Rack({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const rail = { position: 'absolute' as const, top: 0, bottom: 0, width: 16, backgroundColor: colors.rackRail };
  return (
    <View style={{ marginHorizontal: space.xs - GUTTER, paddingHorizontal: 5, paddingVertical: GAP, gap: GAP }}>
      <View style={[rail, { left: 0 }]} />
      <View style={[rail, { right: 0 }]} />
      {children}
    </View>
  );
}

function Led({ state }: { state: 'done' | 'next' | 'todo' }) {
  const reduce = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    // Link lights flicker with traffic; the next device blinks slowly.
    if (!reduce && state === 'done') o.set(withDelay(Math.random() * 1500, withRepeat(withSequence(withTiming(0.35, { duration: 70 }), withTiming(1, { duration: 70 }), withTiming(0.5, { duration: 60 }), withTiming(1, { duration: 1700 })), -1)));
    else if (!reduce && state === 'next') o.set(withRepeat(withTiming(0.25, { duration: 650 }), -1, true));
    else o.set(1);
    return () => cancelAnimation(o);
  }, [o, reduce, state]);
  const style = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View style={[{ width: 11, height: 11, borderRadius: 6, backgroundColor: { done: '#0FA958', next: '#E4002B', todo: '#A9A89D' }[state] }, style]} />;
}

function Port({ plug }: { plug?: string }) {
  const drop = useSharedValue(plug ? 1 : 0);
  useEffect(() => {
    drop.set(withSpring(plug ? 1 : 0, { damping: 11, stiffness: 160 }));
  }, [drop, plug]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, drop.get() * 2), transform: [{ translateY: (1 - drop.get()) * 16 }] }));
  return (
    <View style={{ width: 38, height: 40 }}>
      <Svg width={38} height={40} viewBox="0 0 38 40" style={{ position: 'absolute' }}>
        <Rect width={38} height={40} rx={4} fill="#B4B3A8" />
        <Path d="M5 6h28v22h-7v7H12v-7H5z" fill="#1A2223" />
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: 10, top: 9 }, style]}>
        {plug && (
          <Svg width={18} height={24} viewBox="0 0 18 24">
            <Rect width={18} height={24} rx={3} fill={plug} />
            <Rect x={5} width={8} height={11} fill="rgba(255,255,255,0.45)" />
          </Svg>
        )}
      </Animated.View>
    </View>
  );
}

export interface RackLab {
  id: string;
  title: string;
  detail: string;
  state: 'done' | 'next' | 'todo';
}

export function LabUnits({ labs, onOpen }: { labs: RackLab[]; onOpen: (id: string) => void }) {
  const { colors } = useTheme();
  // Finished neighbors are patched together, two by two, so a cable never crosses unfinished gear.
  const pairs: { a: number; b: number }[] = [];
  for (let i = 0; i < labs.length - 1; i++) {
    if (labs[i].state === 'done' && labs[i + 1].state === 'done') pairs.push({ a: i, b: ++i });
  }
  const colorOf = (i: number) => {
    const n = pairs.findIndex((p) => p.a === i || p.b === i);
    return CABLES[(n >= 0 ? n : i + 2) % CABLES.length];
  };
  const y = (i: number) => i * (UNIT + GAP) + 44;
  return (
    <View style={{ gap: GAP }}>
      {labs.map((l, i) => (
        <Pressy key={l.id} onPress={() => onOpen(l.id)} haptic="medium" pressScale={0.985} sink={2} accessibilityLabel={`${l.title}. ${l.detail}`}>
          <Unit height={UNIT} color={l.state === 'next' ? colors.cta : undefined}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Led state={l.state} />
              <View style={{ flex: 1 }}>
                <Txt variant="headline" color={colors.plateInk} numberOfLines={1} maxFontSizeMultiplier={1.25}>
                  {l.title}
                </Txt>
                <Txt variant="footnote" color={l.state === 'next' ? colors.plateInk : colors.plateMuted} numberOfLines={1} maxFontSizeMultiplier={1.25}>
                  {l.detail}
                </Txt>
              </View>
              <Port plug={l.state === 'done' ? colorOf(i) : undefined} />
            </View>
          </Unit>
        </Pressy>
      ))}
      <View pointerEvents="none" style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 60 }}>
        <Svg width={60} height={labs.length * (UNIT + GAP)}>
          {pairs.map(({ a, b }) => {
            const [y1, y2] = [y(a) - 4, y(b) - 4];
            // The cable leaves the plug downward, bows out past the port and comes back in from below.
            const d = `M19 ${y1}C19 ${y1 + 18} 50 ${y1 + 10} 50 ${y1 + 30}L50 ${y2 - 2}C50 ${y2 + 18} 19 ${y2 + 18} 19 ${y2}`;
            const c = colorOf(a);
            return (
              <React.Fragment key={a}>
                <Path d={d} stroke={shade(c, 0.35)} strokeWidth={8} fill="none" strokeLinecap="round" />
                <Path d={d} stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" />
              </React.Fragment>
            );
          })}
        </Svg>
      </View>
    </View>
  );
}

/** Terminal cursor for the simulator unit. */
export function Cursor({ color }: { color: string }) {
  const reduce = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!reduce) o.set(withRepeat(withSequence(withTiming(1, { duration: 500 }), withTiming(0, { duration: 60 }), withTiming(0, { duration: 440 }), withTiming(1, { duration: 60 })), -1));
    return () => cancelAnimation(o);
  }, [o, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View style={[{ width: 9, height: 17, backgroundColor: color }, style]} />;
}

/** Console buttons, one per device. */
export function DeviceTabs({ names, active, onChange }: { names: string[]; active: string; onChange: (name: string) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: space.xs }} accessibilityRole="tablist" accessibilityLabel="Device">
      {names.map((n) => (
        <Pressy key={n} onPress={() => onChange(n)} haptic="selection" accessibilityRole="tab" accessibilityLabel={`${n} console`} accessibilityState={{ selected: n === active }} style={{ flex: 1, alignItems: 'center', borderRadius: 8, backgroundColor: n === active ? colors.cta : '#4A5C6B' }}>
          <Txt variant="headline" weight="800" color={n === active ? colors.onCta : '#FFFFFF'}>
            {n}
          </Txt>
        </Pressy>
      ))}
    </View>
  );
}
