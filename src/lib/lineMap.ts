// Geometry for the exam line map on Home. Each exam section is a line; its
// topics are stops spaced evenly along it, and every line ends at Exam day.

import { Topic } from './types';

export interface Pt {
  x: number;
  y: number;
}

export const MAP_W = 360;
export const MAP_H = 414;
export const TERMINUS = { x: 222, y: 356, w: 82, h: 24 };

interface LineShape {
  points: Pt[];
  label: { x: number; y: number; align: 'left' | 'right' };
}

const P = (...n: number[]): Pt[] => Array.from({ length: n.length / 2 }, (_, i) => ({ x: n[i * 2], y: n[i * 2 + 1] }));

export const LINES: Record<Topic, LineShape> = {
  1: { points: P(40, 42, 150, 42, 215, 107, 215, 222, 262, 269, 262, 366), label: { x: 26, y: 20, align: 'left' } },
  2: { points: P(40, 122, 120, 122, 200, 202, 200, 234, 248, 282, 248, 366), label: { x: 26, y: 100, align: 'left' } },
  3: { points: P(40, 222, 130, 222, 234, 326, 234, 366), label: { x: 26, y: 200, align: 'left' } },
  4: { points: P(322, 34, 322, 142, 276, 188, 276, 366), label: { x: 342, y: 12, align: 'right' } },
  5: { points: P(334, 210, 334, 262, 290, 306, 290, 366), label: { x: 350, y: 188, align: 'right' } },
  6: { points: P(40, 317, 120, 317, 170, 367, 234, 367), label: { x: 26, y: 295, align: 'left' } },
};

export const pathOf = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('');

const lengths = (pts: Pt[]) => pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));

export const lineLength = (section: Topic) => lengths(LINES[section].points).reduce((a, b) => a + b, 0);

/** The point a given distance along a polyline (clamped to its ends). */
export function pointAt(pts: Pt[], distance: number): Pt {
  let left = Math.max(0, distance);
  const segs = lengths(pts);
  for (let i = 0; i < segs.length; i++) {
    if (left <= segs[i]) {
      const f = segs[i] ? left / segs[i] : 0;
      return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f };
    }
    left -= segs[i];
  }
  return pts[pts.length - 1];
}

/** Distance along the line of each stop, leaving room before the Exam day terminus. */
export function stopDistances(section: Topic, count: number): number[] {
  const usable = lengths(LINES[section].points).reduce((a, b) => a + b, 0) - 64;
  return Array.from({ length: count }, (_, i) => (count > 1 ? (usable * i) / (count - 1) : 0));
}

export const stops = (section: Topic, count: number): Pt[] => stopDistances(section, count).map((d) => pointAt(LINES[section].points, d));

/** Evenly spaced points from the start of a line to a distance, for moving a train along it. */
export function track(section: Topic, distance: number, samples = 24): Pt[] {
  return Array.from({ length: samples }, (_, i) => pointAt(LINES[section].points, (distance * i) / (samples - 1)));
}

/** The line closest to a point, or null if none is within `reach`. */
export function nearestLine(p: Pt, reach: number): Topic | null {
  let best: Topic | null = null;
  let bestDist = reach;
  for (const id of [1, 2, 3, 4, 5, 6] as Topic[]) {
    const pts = LINES[id].points;
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const f = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
      const d = Math.hypot(p.x - a.x - f * dx, p.y - a.y - f * dy);
      if (d < bestDist) {
        bestDist = d;
        best = id;
      }
    }
  }
  return best;
}
