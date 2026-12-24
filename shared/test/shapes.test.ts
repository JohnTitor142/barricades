import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hits } from '../src/shapes.ts';

test('cercle et anneau : le centre d’un anneau est sûr', () => {
  assert.ok(hits({ kind: 'circle', x: 0, y: 0, r: 10 }, 25, 0, 16));
  const ring = { kind: 'ring', x: 0, y: 0, r1: 100, r2: 130 } as const;
  assert.ok(!hits(ring, 0, 0, 16));
  assert.ok(hits(ring, 115, 0, 16));
  assert.ok(!hits(ring, 200, 0, 16));
});

test('secteur : devant oui, derrière non', () => {
  const s = { kind: 'sector', x: 0, y: 0, r: 100, angle: 0, half: Math.PI / 4 } as const;
  assert.ok(hits(s, 60, 0, 16));
  assert.ok(!hits(s, -60, 0, 16));
  assert.ok(hits(s, 50, 62, 16), 'le bord du joueur mord sur le côté du cône');
});

test('rectangle : longueur et largeur', () => {
  const r = { kind: 'rect', x: 0, y: 0, angle: Math.PI / 2, length: 200, halfWidth: 40 } as const;
  assert.ok(hits(r, 0, 150, 16));
  assert.ok(!hits(r, 80, 150, 16));
  assert.ok(!hits(r, 0, 240, 16));
});
