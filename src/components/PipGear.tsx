// What Pip can wear, drawn on the same 100x100 grid as Mascot.

import React from 'react';
import { Circle, G, Line, Path, Rect } from 'react-native-svg';
import type { GearId } from '../lib/locker';

const INK = '#14213A';

/** Hats tall enough to hide the antenna. */
export const COVERS_ANTENNA: GearId[] = ['party', 'wizard', 'grad', 'crown', 'conductor', 'hardhat', 'beanie'];

export function PipGear({ id }: { id: GearId }) {
  switch (id) {
    case 'headset':
      return (
        <G>
          <Path d="M15 54C13 10 87 10 85 54" stroke="#6B7CA3" strokeWidth={5} fill="none" />
          <Rect x={8} y={44} width={13} height={22} rx={6} fill="#E4002B" />
          <Rect x={79} y={44} width={13} height={22} rx={6} fill="#E4002B" />
          <Path d="M14 66C16 78 26 80 36 78" stroke="#6B7CA3" strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <Circle cx={38} cy={78} r={3.5} fill={INK} />
        </G>
      );
    case 'beanie':
      return (
        <G>
          <Circle cx={50} cy={8} r={7} fill="#FFFFFF" />
          <Path d="M20 34C20 4 80 4 80 34z" fill="#00965E" />
          <Path d="M34 14l-4 18M50 11v20M66 14l4 18" stroke="#007A4C" strokeWidth={3} />
          <Rect x={16} y={27} width={68} height={12} rx={6} fill="#FFFFFF" />
          <Path d="M28 28v10M39 28v10M50 28v10M61 28v10M72 28v10" stroke="#C9D3DF" strokeWidth={2.5} />
        </G>
      );
    case 'conductor':
      return (
        <G>
          <Path d="M22 27L17 11Q50 0 83 11L78 27z" fill="#2F4A8C" />
          <Rect x={21} y={24} width={58} height={9} fill="#FFCC1F" />
          <Path d="M19 33h62Q74 43 50 43T19 33z" fill={INK} />
          <Circle cx={50} cy={16} r={6} fill="#FFCC1F" />
          <Path d="M47 16h6M50 13v6" stroke="#2F4A8C" strokeWidth={2} />
        </G>
      );
    case 'hardhat':
      return (
        <G>
          <Path d="M20 32C20 0 80 0 80 32z" fill="#F28C00" />
          <Path d="M43 8.500h14V32H43z" fill="#FFB042" />
          <Rect x={13} y={29} width={74} height={8} rx={4} fill="#C96F00" />
        </G>
      );
    case 'party':
      return (
        <G>
          <Path d="M31 31L50 3l19 28z" fill="#E4002B" strokeLinejoin="round" />
          <Path d="M42 15l16 7M37 23l24 8" stroke="#FFCC1F" strokeWidth={4} />
          <Circle cx={50} cy={5} r={5} fill="#3D9BE9" />
        </G>
      );
    case 'wizard':
      return (
        <G>
          <Path d="M27 32Q42 18 46 3Q56 0 62 9Q54 8 56 14Q62 26 73 32z" fill="#6A3389" />
          <Path d="M10 34Q50 21 90 34Q50 45 10 34z" fill="#7A3E9D" />
          <Path d="M50 18l1.700 3.500 3.800.6-2.700 2.700.6 3.800-3.400-1.800-3.400 1.800.6-3.800-2.700-2.700 3.800-.6z" fill="#FFCC1F" />
        </G>
      );
    case 'grad':
      return (
        <G>
          <Path d="M27 20v13q23 9 46 0V20z" fill="#22355E" />
          <Path d="M50 3L92 17 50 31 8 17z" fill={INK} stroke="#3B4E7C" strokeWidth={1.500} />
          <Path d="M50 17l33 4v14" stroke="#FFCC1F" strokeWidth={2.500} fill="none" />
          <Rect x={80} y={33} width={6} height={9} rx={2} fill="#FFCC1F" />
        </G>
      );
    case 'crown':
      return (
        <G>
          <Path d="M24 32L20 8l15 11L50 3l15 16L80 8l-4 24z" fill="#FFCC1F" stroke="#D9A400" strokeWidth={2} strokeLinejoin="round" />
          <Circle cx={50} cy={23} r={4} fill="#E4002B" />
          <Circle cx={34} cy={25} r={3} fill="#0077C8" />
          <Circle cx={66} cy={25} r={3} fill="#00965E" />
        </G>
      );
    case 'bowtie':
      return (
        <G>
          <Path d="M50 82L33 73v18zM50 82l17-9v18z" fill="#E4002B" strokeLinejoin="round" />
          <Circle cx={50} cy={82} r={5} fill="#A80020" />
        </G>
      );
    case 'shades':
      return (
        <G>
          <Path d="M19 47h62" stroke={INK} strokeWidth={4} />
          <Path d="M27 46h20v5q0 9-10 9t-10-9zM53 46h20v5q0 9-10 9t-10-9z" fill={INK} />
          <Path d="M32 49l5 0M58 49l5 0" stroke="#7F93BF" strokeWidth={2.500} strokeLinecap="round" />
        </G>
      );
    case 'scarf':
      return (
        <G>
          <Path d="M62 78h13v18H62z" fill="#C40026" />
          <Path d="M62 92h13" stroke="#FFFFFF" strokeWidth={3} />
          <Path d="M20 73Q50 90 80 73v9Q50 97 20 82z" fill="#E4002B" />
          <Path d="M34 79l-2 9M50 82v9" stroke="#FFFFFF" strokeWidth={3} />
        </G>
      );
    case 'goggles':
      return (
        <G>
          <Line x1={16} y1={50} x2={84} y2={50} stroke={INK} strokeWidth={6} />
          <Circle cx={37} cy={51} r={12} fill="#BFE8FF" fillOpacity={0.55} stroke="#F28C00" strokeWidth={4} />
          <Circle cx={63} cy={51} r={12} fill="#BFE8FF" fillOpacity={0.55} stroke="#F28C00" strokeWidth={4} />
          <Path d="M30 47l5-4M56 47l5-4" stroke="#FFFFFF" strokeWidth={2.500} strokeLinecap="round" />
        </G>
      );
  }
}
