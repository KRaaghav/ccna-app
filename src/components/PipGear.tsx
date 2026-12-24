// What Pip can wear, drawn on the same 100x100 grid as Mascot.

import React from 'react';
import { Circle, G, Line, Path, Rect } from 'react-native-svg';
import type { GearId } from '../lib/locker';

const INK = '#14213A';

/** Hats tall enough to hide the antenna. */
export const COVERS_ANTENNA: GearId[] = ['party', 'wizard', 'grad', 'crown', 'conductor', 'hardhat', 'beanie', 'nightcap', 'detective'];

export function PipGear({ id }: { id: GearId }) {
  switch (id) {
    case 'nightcap':
      return (
        <G>
          <Path d="M20 34C22 6 62 -4 90 20Q96 26 93 40Q84 26 74 24Q80 28 80 34z" fill="#6A7FD6" />
          <Path d="M34 13l-6 18M54 6l-2 25M72 11l-4 14" stroke="#8D9FEA" strokeWidth={4} />
          <Circle cx={92} cy={43} r={6} fill="#FFFFFF" />
          <Rect x={16} y={28} width={68} height={11} rx={5.5} fill="#FFFFFF" />
        </G>
      );
    case 'detective':
      return (
        <G>
          <Path d="M24 31C24 6 38 4 50 9C62 4 76 6 76 31z" fill="#8A6A45" />
          <Path d="M50 9v22M36 8v23M64 8v23M25 20h50" stroke="#6E5233" strokeWidth={2} />
          <Path d="M6 36Q14 26 50 26T94 36Q72 40 50 38T6 36z" fill="#6E5233" />
          <Rect x={24} y={24} width={52} height={5} fill="#3F2F1D" />
        </G>
      );
    case 'medal':
      return (
        <G>
          <Path d="M36 74l10 12M64 74L54 86" stroke="#E4002B" strokeWidth={6} />
          <Circle cx={50} cy={89} r={9} fill="#FFCC1F" stroke="#C99A00" strokeWidth={2} />
          <Path d="M46 89l3 3 5-6" stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      );
    case 'mug':
      return (
        <G>
          <Path d="M78 56q-3-4 0-8M86 56q-3-4 0-8" stroke="#B9C4D6" strokeWidth={2.500} fill="none" strokeLinecap="round" />
          <Path d="M91 66h3q5 0 5 5t-5 5h-3" stroke="#D9DEE8" strokeWidth={3.500} fill="none" />
          <Path d="M72 60h20v17q0 5-5 5H77q-5 0-5-5z" fill="#FFFFFF" stroke="#C9D3DF" strokeWidth={1.500} />
          <Rect x={72} y={67} width={20} height={5} fill="#E4002B" />
        </G>
      );
    case 'tester':
      return (
        <G>
          <Path d="M82 84q0 10-12 10" stroke="#00965E" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Rect x={72} y={48} width={20} height={36} rx={4} fill="#FFCC1F" stroke="#C99A00" strokeWidth={1.500} />
          <Rect x={75} y={52} width={14} height={10} rx={1.500} fill={INK} />
          <Path d="M77 58l3-3 3 2 4-3" stroke="#4FE09B" strokeWidth={1.500} fill="none" />
          <Circle cx={78} cy={69} r={2} fill="#00965E" />
          <Circle cx={86} cy={69} r={2} fill="#00965E" />
          <Circle cx={78} cy={76} r={2} fill="#E4002B" />
          <Circle cx={86} cy={76} r={2} fill="#00965E" />
        </G>
      );
    case 'flag':
      return (
        <G>
          <Line x1={84} y1={90} x2={84} y2={36} stroke="#8A6A45" strokeWidth={3.500} strokeLinecap="round" />
          <Path d="M84 37Q92 33 99 38V54Q92 49 84 53z" fill="#00965E" stroke="#FFFFFF" strokeWidth={1} />
          <Circle cx={84} cy={71} r={5.500} fill="#FFFFFF" stroke="#C9D3DF" strokeWidth={1.500} />
        </G>
      );
    case 'lantern':
      return (
        <G>
          <Circle cx={84} cy={72} r={16} fill="#FFCC1F" opacity={0.25} />
          <Path d="M77 60q7-12 14 0" stroke="#6B7CA3" strokeWidth={2.500} fill="none" />
          <Rect x={75} y={59} width={18} height={4} rx={2} fill="#3B4E7C" />
          <Rect x={77} y={63} width={14} height={17} rx={3} fill="#FFE7A0" />
          <Path d="M84 66q5 6 0 11q-5-5 0-11z" fill="#F28C00" />
          <Rect x={75} y={80} width={18} height={5} rx={2} fill="#3B4E7C" />
        </G>
      );
    case 'trophy':
      return (
        <G>
          <Path d="M74 56h-4q0 10 7 10M92 56h4q0 10-7 10" stroke="#D9A400" strokeWidth={2.500} fill="none" />
          <Path d="M74 52h18v8q0 11-9 12q-9-1-9-12z" fill="#FFCC1F" stroke="#D9A400" strokeWidth={1.500} />
          <Rect x={81} y={71} width={4} height={7} fill="#D9A400" />
          <Rect x={75} y={78} width={16} height={6} rx={2} fill={INK} />
          <Path d="M83 55l1.200 2.600 2.800.3-2 2 .5 2.900-2.500-1.400-2.500 1.400.5-2.900-2-2 2.800-.3z" fill="#FFFFFF" />
        </G>
      );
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
    default:
      return null; // paint and places aren't worn
  }
}
