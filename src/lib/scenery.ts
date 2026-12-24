// Shapes for the night outside the Quiet car. Every shape repeats after `w`,
// so a strip can slide past forever without a visible seam.

import { seeded } from './random';

/** Rolling hills. `waves` are whole numbers of bumps per strip, so the ends meet. */
export function hills(w: number, h: number, top: number, waves: [number, number][], seed = 0): string {
  const y = (x: number) => top + waves.reduce((s, [k, a], i) => s + a * Math.sin((2 * Math.PI * k * x) / w + seed + i * 1.7), 0);
  let d = `M0 ${h}`;
  for (let x = 0; x <= w; x += w / 90) d += `L${x.toFixed(1)} ${y(Math.min(x, w)).toFixed(1)}`;
  return `${d}L${w} ${y(w).toFixed(1)}L${w} ${h}Z`;
}

/** Pine trees standing on `ground`. None crosses the ends of the strip. */
export function pines(w: number, ground: number, count: number, seed: number): string {
  const rng = seeded(seed);
  return Array.from({ length: count }, (_, i) => {
    const size = 26 + rng() * 44;
    const x = Math.min(w - size / 2, Math.max(size / 2, ((i + 0.15 + rng() * 0.7) * w) / count));
    const tier = (k: number) => `M${(x - size * (0.16 + k * 0.1)).toFixed(1)} ${(ground - size * (0.95 - k * 0.32)).toFixed(1)}L${x.toFixed(1)} ${(ground - size * (1.5 - k * 0.3)).toFixed(1)}L${(x + size * (0.16 + k * 0.1)).toFixed(1)} ${(ground - size * (0.95 - k * 0.32)).toFixed(1)}Z`;
    return `${tier(0)}${tier(1)}${tier(2)}M${(x - 2).toFixed(1)} ${(ground - size * 0.35).toFixed(1)}h4V${ground + 4}h-4Z`;
  }).join('');
}

/** Scattered points, as [x 0-1, y 0-1, size]. */
export function scatter(count: number, seed: number): [number, number, number][] {
  const rng = seeded(seed);
  return Array.from({ length: count }, () => [rng(), rng(), rng()]);
}
