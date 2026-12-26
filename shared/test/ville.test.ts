import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOURG } from '../src/content/bourg.ts';
import { SLAYER } from '../src/content/weapon.ts';
import { type Place, arrival, corners, explore, floorAt, stand, stationNear, walkIn } from '../src/ville.ts';

const start = arrival(BOURG);
const reach = explore(BOURG, start);
const metresTo = ([x, z, y]: readonly [number, number, number]) => Math.min(...reach.filter(({ at }) => Math.abs(at.y - y) < 0.5 && Math.hypot(at.x - x, at.z - z) < 0.75).map((r) => r.metres));
const go = (p: Place, dx: number, dz: number) => walkIn(BOURG, p, dx, dz);
const at = (x: number, z: number, y = 0): Place => { const p = stand(BOURG, x, z, y); assert.ok(p, `${x}, ${z}`); return p; };

test('bourg : chaque station est accessible à pied depuis l’arrivée, en moins de 10 s de course', (t) => {
  for (const s of BOURG.stations) {
    assert.ok(stand(BOURG, ...s.at), `${s.name} : on ne peut pas s’y tenir`);
    const seconds = metresTo(s.at) / SLAYER.run;
    t.diagnostic(`${s.name} : ${seconds.toFixed(1)} s`);
    assert.ok(seconds < 10, `${s.name} : ${seconds} s`);
  }
});

test('bourg : chaque sol est accessible, donc aucun quartier isolé', () => {
  for (const f of new Set(BOURG.floors.map((x) => x.name))) assert.ok(reach.some(({ at }) => at.floor === f), f);
});

test('bourg : à chaque station, c’est bien elle qui répond ; au milieu de la place, aucune', () => {
  for (const s of BOURG.stations) assert.equal(stationNear(BOURG, at(...s.at))?.id, s.id);
  assert.equal(stationNear(BOURG, start), null);
});

test('bourg : on monte à la guilde par l’escalier, pas à travers le mur de la terrasse', () => {
  assert.equal(go(at(0, -9), 0, -10).y, 3);
  const wall = go(at(-9, -14), 0, -10);
  assert.equal(wall.y, 0);
  assert.ok(wall.z > -17);
});

test('bourg : on passe l’étang par le pont, pas dans l’eau', () => {
  assert.ok(Math.abs(go(at(-33, -5), 0, 15).z - 10) < 0.01);
  assert.equal(floorAt(BOURG, -29, 2, 0), null);
});

test('bourg : contre un mur on glisse au lieu de rester collé, et on ne sort pas du bourg', () => {
  const p = go(at(-10, 1), 9, 0);
  assert.ok(p.x < -2.8 && p.x > -4);
  const slid = go(at(4, 20), 5, -4);
  assert.ok(slid.x < 5 && slid.z < 16.9);
  for (const [dx, dz] of [[90, 0], [-90, 0], [0, 90], [0, -90]]) assert.ok(floorAt(BOURG, go(start, dx, dz).x, go(start, dx, dz).z, go(start, dx, dz).y));
});

test('bourg : un obstacle a une vraie hauteur', () => {
  for (const s of BOURG.solids) { assert.ok(s.top > s.y, s.name); assert.ok(corners(s).length >= 3); }
});
