// Le carnet de chasse : ce qu'il affiche doit rester vrai quand on règle un monstre.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BOSSES, VOUIVRE } from '../src/content/bosses.ts';
import { blows, filmOf, noteOf, reach } from '../src/notes.ts';

const CARNET = new URL('../../client/src/maquette3d/assets/carnet/', import.meta.url);
const attack = (id: string) => VOUIVRE.attacks.find((a) => a.id === id)!;

test('carnet : annonce, frappe, ouverture et suites viennent de la fiche', () => {
  const snap = noteOf(VOUIVRE, attack('snap'));
  assert.deepEqual([snap.warn, snap.strike, snap.hits], [600, 90, 1]);
  assert.equal(snap.open, attack('snap').total - 690);
  assert.ok(noteOf(VOUIVRE, attack('cleave')).next.includes('lash'));
  assert.deepEqual([noteOf(VOUIVRE, attack('embers')).strike, noteOf(VOUIVRE, attack('embers')).hits], [0, 3]); // un projectile n'a pas de durée de frappe
  assert.equal(reach(attack('lash'), 0), null); // ne vient qu'à la suite d'un autre coup
});

test('carnet : un film au plus de 24 images, serré autour des coups', () => {
  for (const { id, attacks } of Object.values(BOSSES)) for (const a of attacks) {
    const times = filmOf(a);
    assert.ok(times.length <= 25 && times.every((t, i) => !i || t > times[i - 1]), `${id}/${a.id}`);
    for (const [from, to] of blows(a).slice(0, 1)) assert.ok(times.some((t) => t >= from && t <= Math.max(to, from + 150)), `${id}/${a.id} : le coup se voit`);
  }
});

test('carnet : chaque attaque est filmée, avec ses temps actuels (sinon : node tools/carnet.mjs <monstre>)', () => {
  const films = JSON.parse(readFileSync(new URL('films.json', CARNET), 'utf8'));
  for (const { id, attacks } of Object.values(BOSSES)) {
    assert.ok(existsSync(new URL(`${id}.webp`, CARNET)), `${id} : pas filmé`);
    assert.deepEqual(films[id]?.films, Object.fromEntries(attacks.map((a) => [a.id, filmOf(a)])), `${id} : films à refaire`);
    assert.ok(Object.keys(films[id].rest).length >= 2, id);
  }
});
