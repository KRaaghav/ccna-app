// Shared motion values: short and purposeful. Reanimated respects the system
// Reduce Motion setting for springs and layout animations by default.

import { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

export const duration = { fast: 150, base: 220, slow: 320 } as const;

/** Press feedback: quick and slightly bouncy. */
export const pressSpring = { damping: 18, stiffness: 320, mass: 0.6 } as const;

/** Progress bars and rings. */
export const progressSpring = { damping: 20, stiffness: 120 } as const;

/** Standard entrance for list items; pass an index to stagger (capped so long lists don't lag). */
export const enter = (index = 0) => FadeInDown.duration(duration.base).delay(Math.min(index, 8) * 40);

export const fadeIn = FadeIn.duration(duration.base);
export const fadeOut = FadeOut.duration(duration.fast);
export const layout = LinearTransition.duration(duration.base);
