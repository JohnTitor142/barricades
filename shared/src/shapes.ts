// Formes de touche. Toute la logique est sur un plan (vue de dessus) : la 3D de P0 bis utilisera les mêmes.
import { angleDiff, clamp } from './math.ts';

export type Shape =
  | { kind: 'circle'; x: number; y: number; r: number }
  | { kind: 'ring'; x: number; y: number; r1: number; r2: number }
  | { kind: 'sector'; x: number; y: number; r: number; angle: number; half: number }
  | { kind: 'rect'; x: number; y: number; angle: number; length: number; halfWidth: number };

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - ax - dx * k, py - ay - dy * k);
}

/** Le cercle (cx, cy, cr) touche-t-il la forme ? */
export function hits(s: Shape, cx: number, cy: number, cr: number): boolean {
  const dx = cx - s.x;
  const dy = cy - s.y;
  const d = Math.hypot(dx, dy);
  switch (s.kind) {
    case 'circle':
      return d <= s.r + cr;
    case 'ring':
      return d + cr >= s.r1 && d - cr <= s.r2;
    case 'sector': {
      if (d > s.r + cr) return false;
      if (d <= cr) return true;
      if (Math.abs(angleDiff(Math.atan2(dy, dx), s.angle)) <= s.half) return true;
      return [-s.half, s.half].some((h) =>
        distToSegment(cx, cy, s.x, s.y, s.x + Math.cos(s.angle + h) * s.r, s.y + Math.sin(s.angle + h) * s.r) <= cr);
    }
    case 'rect': {
      const along = dx * Math.cos(s.angle) + dy * Math.sin(s.angle);
      const side = -dx * Math.sin(s.angle) + dy * Math.cos(s.angle);
      return Math.hypot(along - clamp(along, 0, s.length), side - clamp(side, -s.halfWidth, s.halfWidth)) <= cr;
    }
  }
}
