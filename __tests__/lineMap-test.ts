import { SECTIONS, topicsForSection } from '../src/data/blueprint';
import { LINES, MAP_H, MAP_W, nearestLine, pointAt, stopDistances, stops, TERMINUS, track } from '../src/lib/lineMap';

describe('line map', () => {
  it('walks along a polyline and clamps to its ends', () => {
    const l = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
    expect(pointAt(l, 5)).toEqual({ x: 5, y: 0 });
    expect(pointAt(l, 15)).toEqual({ x: 10, y: 5 });
    expect(pointAt(l, -3)).toEqual({ x: 0, y: 0 });
    expect(pointAt(l, 99)).toEqual({ x: 10, y: 10 });
  });

  it('gives every topic its own stop, on the map and before Exam day', () => {
    const all = SECTIONS.flatMap((s) => stops(s.id, topicsForSection(s.id).length));
    for (const p of all) {
      expect(p.x).toBeGreaterThanOrEqual(10);
      expect(p.x).toBeLessThanOrEqual(MAP_W - 10);
      expect(p.y).toBeLessThanOrEqual(MAP_H);
      const inTerminus = p.x > TERMINUS.x - 6 && p.x < TERMINUS.x + TERMINUS.w + 6 && p.y > TERMINUS.y - 6;
      expect(inTerminus).toBe(false);
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y)).toBeGreaterThan(13);
  });

  it('ends the train exactly at the next stop', () => {
    const d = stopDistances(3, 5)[3];
    const t = track(3, d);
    expect(t[t.length - 1]).toEqual(stops(3, 5)[3]);
  });

  it('finds the tapped line, and nothing in empty space', () => {
    for (const s of SECTIONS) expect(nearestLine({ x: LINES[s.id].points[0].x + 2, y: LINES[s.id].points[0].y + 3 }, 20)).toBe(s.id);
    expect(nearestLine({ x: 40, y: 400 }, 20)).toBeNull();
  });
});
