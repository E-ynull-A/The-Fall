import { PROVINCES } from './provinces';
import { MAP4K, MAP4K_PAINTED_OWNER, MAP4K_PROVINCE_LABELS, MAP4K_PROVINCE_SHAPES } from './mapGeometry4k';

type Pt = [number, number];

const parse = (d: string): Pt[] =>
  [...d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => [Number(m[1]), Number(m[2])]);

const POLYS: Record<string, Pt[]> = Object.fromEntries(Object.entries(MAP4K_PROVINCE_SHAPES).map(([id, d]) => [id, parse(d)]));
const poly = (id: string): Pt[] => POLYS[id] ?? [];

const inside = ([x, y]: Pt, poly: Pt[]) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

const segDist = ([px, py]: Pt, [ax, ay]: Pt, [bx, by]: Pt) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};

/** Vertices of a lying within 2.5 map units of b's outline. */
const sharedVertices = (a: Pt[], b: Pt[]) =>
  a.filter((p) => b.some((q, i) => segDist(p, q, b[(i + 1) % b.length]!) < 2.5)).length;

describe('4K map geometry', () => {
  it('has a shape, a label and a painted realm for every province', () => {
    for (const p of PROVINCES) {
      expect(POLYS[p.id]?.length).toBeGreaterThan(20);
      expect(MAP4K_PROVINCE_LABELS[p.id]).toBeDefined();
      expect(MAP4K_PAINTED_OWNER[p.id]).toBe(p.ownerId);
    }
    expect(Object.keys(MAP4K_PROVINCE_SHAPES)).toHaveLength(PROVINCES.length);
  });

  it('keeps every shape and label inside the artwork, labels inside their own province', () => {
    for (const p of PROVINCES) {
      for (const [x, y] of poly(p.id)) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(MAP4K.width);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(MAP4K.height);
      }
      const { x, y } = MAP4K_PROVINCE_LABELS[p.id]!;
      expect({ id: p.id, inside: inside([x, y], poly(p.id)) }).toEqual({ id: p.id, inside: true });
    }
  });

  it('traces borders that match the gameplay neighbor lists exactly', () => {
    const ids = PROVINCES.map((p) => p.id);
    for (const a of ids) {
      const touching = ids
        .filter((b) => b !== a && sharedVertices(poly(a), poly(b)) >= 5)
        .sort();
      const expected = [...PROVINCES.find((p) => p.id === a)!.neighbors].sort();
      expect({ id: a, neighbors: touching }).toEqual({ id: a, neighbors: expected });
    }
  });
});
