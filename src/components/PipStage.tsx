// Pip standing somewhere: the locker room, or a place you've unlocked.

import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import type { Gear, GearId, Outfit } from '../lib/locker';
import { radius } from '../theme';
import { Mascot, MascotMood } from './Mascot';

const many = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Backdrops share a 400x240 drawing. The floor starts at y=188, where Pip stands. */
function Backdrop({ id }: { id: GearId | null }) {
  switch (id) {
    case 'platform':
      return (
        <G>
          <Rect x={-300} width={1000} height={240} fill="#EFEBDD" />
          {many(26).map((i) => (
            <Line key={i} x1={-300 + i * 40} y1={0} x2={-300 + i * 40} y2={120} stroke="#DDD7C3" strokeWidth={2} />
          ))}
          <Path d="M-300 40h1000M-300 80h1000" stroke="#DDD7C3" strokeWidth={2} />
          <Rect x={-300} y={120} width={1000} height={14} fill="#0077C8" />
          <Rect x={22} y={44} width={112} height={40} rx={6} fill="#14213A" />
          <SvgText x={78} y={71} fontSize={20} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
            Uplink
          </SvgText>
          <Circle cx={326} cy={64} r={26} fill="#FFFFFF" stroke="#14213A" strokeWidth={6} />
          <Path d="M326 64V48M326 64l11 6" stroke="#14213A" strokeWidth={4} strokeLinecap="round" />
          <Rect x={286} y={156} width={92} height={9} rx={3} fill="#A9572B" />
          <Path d="M298 165v24M366 165v24" stroke="#6E3A1C" strokeWidth={6} />
          <Rect x={-300} y={188} width={1000} height={60} fill="#B9B5A6" />
          <Rect x={-300} y={214} width={1000} height={9} fill="#FFCC1F" />
        </G>
      );
    case 'servers':
      return (
        <G>
          <Rect x={-300} width={1000} height={240} fill="#101A33" />
          {many(10).map((r) => (
            <G key={r}>
              <Rect x={-296 + r * 100} y={14} width={88} height={176} rx={5} fill="#22304F" />
              {many(8).map((u) => (
                <G key={u}>
                  <Rect x={-288 + r * 100} y={24 + u * 20} width={72} height={14} rx={2} fill="#0B1224" />
                  {many(4).map((l) => (
                    <Circle key={l} cx={-279 + r * 100 + l * 9} cy={31 + u * 20} r={2.4} fill={(r * 5 + u * 3 + l) % 7 === 0 ? '#FFB042' : '#4FE09B'} />
                  ))}
                </G>
              ))}
            </G>
          ))}
          <Rect x={-300} y={188} width={1000} height={60} fill="#33405F" />
          <Path d="M-300 206h1000M-300 226h1000" stroke="#46557A" strokeWidth={2} />
        </G>
      );
    case 'nighttrain':
      return (
        <G>
          <Rect x={-300} width={1000} height={240} fill="#2B2450" />
          {many(4).map((i) => (
            <G key={i} transform={`translate(${-270 + i * 232} 0)`}>
              <Rect x={0} y={22} width={206} height={128} rx={26} fill="#1A2456" stroke="#4A4180" strokeWidth={9} />
              <Path d="M6 124Q50 88 102 112T200 104V130Q200 145 180 145H26Q6 145 6 128z" fill="#0D1333" />
              {many(7).map((s) => (
                <Circle key={s} cx={26 + ((s * 53) % 158)} cy={40 + ((s * 31) % 46)} r={1.7} fill="#FFFFFF" />
              ))}
              {i % 2 === 1 && <Circle cx={150} cy={62} r={16} fill="#FFF1DA" />}
            </G>
          ))}
          <Rect x={-300} y={162} width={1000} height={10} fill="#4A4180" />
          <Rect x={-300} y={188} width={1000} height={60} fill="#17142E" />
        </G>
      );
    case 'desk':
      return (
        <G>
          <Rect x={-300} width={1000} height={240} fill="#D9A066" />
          {many(150).map((i) => (
            <Circle key={i} cx={-290 + (i % 30) * 34} cy={18 + Math.floor(i / 30) * 32} r={2.5} fill="#B57F48" />
          ))}
          <Path d="M52 38v52" stroke="#E4002B" strokeWidth={11} strokeLinecap="round" />
          <Path d="M52 86v34" stroke="#C9D3DF" strokeWidth={5} strokeLinecap="round" />
          <Path d="M104 38q-14 26-4 60M118 38q14 26 4 60" stroke="#0077C8" strokeWidth={8} fill="none" strokeLinecap="round" />
          <Path d="M100 98l10 20 12-20z" fill="#6B7CA3" />
          <Circle cx={322} cy={72} r={30} fill="none" stroke="#00965E" strokeWidth={9} />
          <Circle cx={322} cy={72} r={19} fill="none" stroke="#00B874" strokeWidth={6} />
          <Rect x={-300} y={188} width={1000} height={16} fill="#8A5A2E" />
          <Rect x={-300} y={204} width={1000} height={40} fill="#6E4522" />
          <Rect x={292} y={168} width={74} height={20} rx={4} fill="#22355E" />
          {many(5).map((i) => (
            <Rect key={i} x={299 + i * 12} y={174} width={8} height={7} rx={1} fill={i === 3 ? '#FFB042' : '#4FE09B'} />
          ))}
        </G>
      );
    case 'summit':
      return (
        <G>
          <Defs>
            <LinearGradient id="pip-dawn" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#5AA9E6" />
              <Stop offset="1" stopColor="#FFE0B5" />
            </LinearGradient>
          </Defs>
          <Rect x={-300} width={1000} height={240} fill="url(#pip-dawn)" />
          <Circle cx={92} cy={78} r={26} fill="#FFF6DF" />
          <Path d="M-300 170L-180 90 -90 150 10 84 110 160 220 70 330 150 440 80 560 160 700 100V240H-300z" fill="#8FA9CF" />
          <Path d="M220 70l-26 22 14 2 10 10 12-12 16 2z" fill="#FFFFFF" />
          <Path d="M-300 214Q-60 196 60 200Q130 176 200 182Q290 178 350 202Q520 200 700 216V240H-300z" fill="#FFFFFF" />
          <Path d="M306 188V92" stroke="#6E3A1C" strokeWidth={5} strokeLinecap="round" />
          <Path d="M308 94q24-9 48 2v32q-24-10-48 0z" fill="#E4002B" />
        </G>
      );
    default:
      return (
        <G>
          <Rect x={-300} width={1000} height={240} fill="#BFD9EE" />
          {many(17).map((i) => (
            <G key={i}>
              <Rect x={-298 + i * 60} y={18} width={54} height={170} rx={4} fill={i % 3 === 1 ? '#5D9CCB' : '#7DB3DA'} />
              <Path d={`M${-284 + i * 60} 36h26M${-284 + i * 60} 45h26M${-284 + i * 60} 54h26`} stroke="#3F7FB0" strokeWidth={3} strokeLinecap="round" />
              <Rect x={-256 + i * 60} y={100} width={5} height={16} rx={2} fill="#2D5F88" />
            </G>
          ))}
          <Rect x={-300} y={188} width={1000} height={60} fill="#E8E2CF" />
          <Rect x={-300} y={186} width={1000} height={5} fill="#2D5F88" />
        </G>
      );
  }
}

export function PlaceArt({ id }: { id: GearId | null }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" style={StyleSheet.absoluteFill}>
      <Backdrop id={id} />
    </Svg>
  );
}

/** A place with Pip standing in it. */
export function PipStage({ outfit, height, mood = 'happy', children }: { outfit: Outfit; height: number; mood?: MascotMood; children?: React.ReactNode }) {
  const size = height * 0.66;
  return (
    <View style={{ height, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' }}>
      <PlaceArt id={outfit.place} />
      {/* Feet sit just past the floor line. */}
      <View style={{ position: 'absolute', bottom: height * 0.1 - size * 0.02, width: size * 0.6, height: size * 0.09, borderRadius: size, backgroundColor: 'rgba(10,16,36,0.22)' }} />
      <View style={{ marginBottom: height * 0.1 - size * 0.06 }}>
        <Mascot size={size} mood={mood} wear={outfit} />
      </View>
      {children}
    </View>
  );
}

/** One item on its own: worn by Pip, or a small picture of the place. */
export function GearPreview({ gear, size }: { gear: Gear; size: number }) {
  if (gear.slot !== 'place') return <Mascot size={size} bob={false} wear={{ [gear.slot]: gear.id }} />;
  return (
    <View style={{ width: size * 1.5, height: size, borderRadius: radius.md, overflow: 'hidden' }}>
      <PlaceArt id={gear.id} />
    </View>
  );
}
