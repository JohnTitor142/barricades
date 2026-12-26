import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOURG } from '../src/content/bourg.ts';
import { SLAYER } from '../src/content/weapon.ts';
import { atGate, spawn, type Place, type Point, arrival, corners, explore, floorAt, fromLocal, buried, inside, stand, stationNear, walkIn } from '../src/ville.ts';

const start = arrival(BOURG);
const reach = explore(BOURG, start, 0.7);
const near = ([x, z, y]: readonly [number, number, number], r: number) => reach.filter(({ at }) => Math.abs(at.y - y) < 0.6 && Math.hypot(at.x - x, at.z - z) < r);
const go = (p: Place, dx: number, dz: number) => walkIn(BOURG, p, dx, dz);
const at = (x: number, z: number, y = 0): Place => { const p = stand(BOURG, x, z, y); assert.ok(p, `${x}, ${z}`); return p; };
const called = (name: string) => BOURG.floors.filter((f) => f.name === name);

test('bourg : chaque station est accessible à pied depuis l’arrivée, en moins de 14 s de course', (t) => {
  for (const s of BOURG.stations) {
    assert.ok(stand(BOURG, ...s.at), `${s.name} : on ne peut pas s’y tenir`);
    const seconds = Math.min(...near(s.at, 0.75).map((r) => r.metres)) / SLAYER.run;
    t.diagnostic(`${s.name} : ${seconds.toFixed(1)} s`);
    assert.ok(seconds < 14, `${s.name} : ${seconds} s`);
  }
});

test('bourg : chaque terrain est accessible, et il y a de quoi faire sur les deux rives', (t) => {
  for (const f of new Set(BOURG.floors.map((x) => x.name))) assert.ok(reach.some(({ at }) => at.floor === f), f);
  const [north, south] = ['Rive de la guilde', 'Rive des artisans'].map((name) => corners(called(name)[0]));
  for (const bank of [north, south]) {
    assert.ok(BOURG.stations.filter((s) => inside(bank, s.at[0], s.at[1])).length >= 3);
    assert.ok(BOURG.people.filter((s) => inside(bank, s.at[0], s.at[1])).length >= 8);
  }
  t.diagnostic(`coin le plus éloigné : ${(Math.max(...reach.map((r) => r.metres)) / SLAYER.run).toFixed(1)} s, ${Math.round(reach.length * 0.49)} m² où marcher`);
});

test('bourg : à chaque station, c’est bien elle qui répond ; à l’arrivée, aucune', () => {
  for (const s of BOURG.stations) assert.equal(stationNear(BOURG, at(...s.at))?.id, s.id);
  assert.equal(stationNear(BOURG, start), null);
});

test('bourg : aucun bâtiment n’en chevauche un autre, ni ne déborde dans la rivière ou hors du bourg', () => {
  const big = BOURG.solids.filter((s) => s.kind === 'house' || s.kind === 'tower' || s.look === 'puits' || s.look === 'fontaine').map((s) => ({ s, ring: corners(s) }));
  const label = (ring: readonly Point[], name: string) => `${name} (${ring[2].map(Math.round)})`;
  const dots = (ring: readonly Point[]) => ring.flatMap((a, i) => [0, 0.25, 0.5, 0.75].map((k): Point => { const b = ring[(i + 1) % ring.length]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }));
  const wrong: string[] = [];
  for (const { s, ring } of big) {
    for (const o of big) if (o.s !== s && dots(ring).some(([x, z]) => inside(o.ring, x, z))) wrong.push(`${label(ring, s.name)} touche ${label(o.ring, o.s.name)}`);
    for (const [x, z] of dots(ring)) {
      const under = BOURG.floors.filter((f) => inside(corners(f), x, z));
      if (!under.some((f) => f.y === s.y)) { wrong.push(`${label(ring, s.name)} déborde`); break; }
      if (under.some((f) => f.y !== s.y && (s.y === 0 || f.type))) { wrong.push(`${label(ring, s.name)} entre dans ${under.map((f) => f.name)}`); break; }
    }
  }
  const water = [...BOURG.river.north, ...BOURG.river.south.slice().reverse()];
  for (const s of BOURG.solids) {
    assert.ok(s.top > s.y, s.name);
    if (!s.outline && inside(water, ...s.at)) wrong.push(`${s.name} (${s.at}) dans la rivière`);
  }
  assert.deepEqual(wrong, []);
});

test('bourg : on monte à la guilde par l’escalier, pas à travers le flanc de la terrasse', () => {
  assert.equal(go(at(3, -16), 0, -12).y, 3);
  const flank = go(at(-6, -23), 0, -8);
  assert.equal(flank.y, 0);
  assert.ok(flank.z > -26);
});

test('bourg : on traverse la rivière par chaque pont, jamais dans l’eau', () => {
  for (const name of ['Grand pont', 'Pont des quais', 'Pont du moulin']) {
    const deck = called(name)[1];
    assert.ok(!deck.outline);
    const [[ax, az], [bx, bz]] = [-12.5, 12.5].map((z) => fromLocal(deck.at, deck.turn, 0, z));
    const end = go(at(ax, az), bx - ax, bz - az);
    assert.ok(Math.hypot(end.x - bx, end.z - bz) < 0.1, `${name} : arrêté en ${end.x.toFixed(1)}, ${end.z.toFixed(1)}`);
    const [wx, wz] = fromLocal(deck.at, deck.turn, 8, 0);
    assert.equal(floorAt(BOURG, wx, wz, 0), null);
    const [sx, sz] = fromLocal(deck.at, deck.turn, 4, 8.5);
    const under = go(at(sx, sz), ax - sx, az - sz);
    assert.ok(Math.hypot(under.x - ax, under.z - az) > 8, `${name} : passé à la nage`);
  }
});

test('bourg : contre un mur de biais on glisse au lieu de rester collé, et on ne sort pas du bourg', () => {
  const p = go(at(-2, 20), 9, 1); // il contourne la fontaine
  assert.ok(Math.hypot(p.x + 2, p.z - 20) > 2);
  assert.ok(Math.hypot(p.x - 3, p.z - 20) > 2.4);
  for (let a = 0; a < 6.3; a += 0.3) { const e = go(start, 120 * Math.cos(a), 120 * Math.sin(a)); assert.ok(stand(BOURG, e.x, e.z, e.y)); }
});

test('bourg : on peut aller saluer chaque habitant, sans le traverser, et aucun ne gêne une station', () => {
  for (const { name, at: spot } of BOURG.people) {
    assert.ok(near(spot, 3.5).length, `${name} (${spot}) : inaccessible`);
    assert.equal(floorAt(BOURG, ...spot), null);
    for (const s of BOURG.stations) assert.ok(s.at[2] !== spot[2] || Math.hypot(s.at[0] - spot[0], s.at[1] - spot[1]) > 1, `${name} / ${s.name}`);
  }
});

test('bourg : la caméra connaît la vraie forme des toits', () => {
  const s = BOURG.solids.find((x) => x.look === 'maison')!;
  assert.ok(!s.outline);
  const ridge = fromLocal(s.at, s.turn, 0, 0);
  const edge = fromLocal(s.at, s.turn, s.wide * 0.45, 0);
  assert.ok(buried(BOURG, ...ridge, s.top - 0.3));
  assert.ok(!buried(BOURG, ...edge, s.top - 0.3));
  assert.ok(buried(BOURG, ...edge, 2));
});

test('apparaître : quatre places distinctes à l’arrivée, et devant le portail au retour', () => {
  for (const back of [false, true]) {
    const places = [0, 1, 2, 3].map((n) => spawn(BOURG, back, n));
    assert.equal(new Set(places.map((p) => `${p.x} ${p.z}`)).size, 4);
    assert.ok(places.every((p) => atGate(BOURG, p.x, p.z, p.y) === back));
  }
});
