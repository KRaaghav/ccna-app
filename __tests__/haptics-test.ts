/* eslint-disable @typescript-eslint/no-require-imports */
declare const __dirname: string;
const { readdirSync, readFileSync } = require('fs');
const { join } = require('path');

const SRC = join(__dirname, '../src');
const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));

// Vibration is for outcomes. Adding a file here should be a deliberate choice.
const MAY_VIBRATE = [
  'app/labs/[id].tsx',
  'app/lanterns.tsx',
  'app/onboarding.tsx',
  'app/pomodoro.tsx',
  'app/port-rush.tsx',
  'app/quiz.tsx',
  'app/results/[id].tsx',
  'app/ride/[id].tsx',
  'app/subnet.tsx',
  'app/zen.tsx',
  'components/RewardModal.tsx',
  'components/StreakCelebration.tsx',
];

it('only outcomes vibrate, never buttons, tabs or typing', () => {
  expect(files.filter((f) => /useHaptics\(\)/.test(readFileSync(join(SRC, f), 'utf8')) && f !== 'hooks/useHaptics.ts').sort()).toEqual(MAY_VIBRATE);
});
it('nothing goes around the shared hook', () => {
  expect(files.filter((f) => /expo-haptics|Vibration\.vibrate/.test(readFileSync(join(SRC, f), 'utf8')))).toEqual(['hooks/useHaptics.ts']);
});
