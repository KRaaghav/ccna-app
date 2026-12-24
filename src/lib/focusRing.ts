// Where the focus timer's train is on its loop.

/** Point on a circle, starting at 12 o'clock and going clockwise. `progress` is 0-1. */
export function ringPoint(size: number, r: number, progress: number): { x: number; y: number; angle: number } {
  const a = progress * 2 * Math.PI - Math.PI / 2;
  return { x: size / 2 + r * Math.cos(a), y: size / 2 + r * Math.sin(a), angle: progress * 360 };
}
