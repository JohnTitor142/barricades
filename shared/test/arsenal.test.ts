import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARMS, POWERS } from '../src/content/arsenal.ts';
import { LEATHER, kitOf } from '../src/content/armor.ts';
import { BOSSES } from '../src/content/bosses.ts';
import { MATERIALS } from '../src/content/materials.ts';
import { WEAPONS } from '../src/content/weapons.ts';
import { type Save, canMake, comingSoon, make, owns, readSave, wear, writeSave } from '../src/loot.ts';
import { blade, createSlayer, nock, noInput, stepSlayer } from '../src/slayer.ts';

const NEW = readSave(null);
const kinds = Object.keys(WEAPONS);

test('chaque type a une arme par niveau, de plus en plus forte, et la première est offerte', () => {
  for (const kind of kinds) {
    const line = Object.entries(ARMS).filter(([, a]) => a.kind === kind);
    assert.deepEqual(line.map(([, a]) => a.level), [1, 2, 3, 4, 5]);
    assert.deepEqual(line.map(([, a]) => a.power), POWERS);
    assert.deepEqual(line.map(([id]) => owns(NEW, id)), [true, false, false, false, false]);
    assert.equal(line[0][0], kind); // les sauvegardes d'avant portent le nom du type
  }
  assert.ok(POWERS.every((p, i) => !i || p - POWERS[i - 1] >= (i > 1 ? POWERS[i - 1] - POWERS[i - 2] : 0) - 1e-9));
});

test('recettes : tout matériau existe ; ceux « à venir » ne tombent de personne, les autres si', () => {
  const dropped = new Set(Object.values(BOSSES).flatMap((b) => [b.trophy, ...b.parts.map((p) => p.gives)]).flatMap(Object.keys));
  for (const [id, m] of Object.entries(MATERIALS)) assert.equal(dropped.has(id), !m.soon, id);
  for (const [id, a] of Object.entries(ARMS)) {
    for (const [m, n] of Object.entries(a.cost ?? {})) assert.ok(MATERIALS[m] && n > 0, id);
    assert.equal(comingSoon(id), a.level > 3, id);
  }
});

/** Un coup par type, avec la force de cette arme. */
function hit(kind: string, power: number): number {
  const s = createSlayer(WEAPONS[kind], 0, 0, 0, kitOf(LEATHER, power));
  for (let i = 0; i < 200; i++) {
    stepSlayer(s, { ...noInput(), left: i === 0 });
    const damage = blade(s)?.damage ?? nock(s)?.damage;
    if (damage) return damage;
  }
  throw new Error(`${kind} : aucun coup`);
}
test('la force de l’arme multiplie ses dégâts, à la lame comme à la flèche', () => {
  for (const kind of kinds) for (const power of POWERS) assert.ok(Math.abs(hit(kind, power) - hit(kind, 1) * power) <= 1, `${kind} x${power}`);
});

test('fabriquer une arme la paie et la met en main ; on ne tient que ce qu’on a', () => {
  const rich: Save = { ...NEW, bag: { cuir: 6 }, weapon: 'arc' };
  assert.equal(canMake(NEW, 'epee_behemoth'), false);
  assert.equal(wear(rich, 'epee_behemoth'), rich);
  const done = make(rich, 'epee_behemoth');
  assert.deepEqual([done.bag, done.made, done.weapon, done.worn], [{ cuir: 1 }, ['epee_behemoth'], 'epee_behemoth', LEATHER]);
  assert.equal(wear(done, 'lames').weapon, 'lames');
  assert.deepEqual(readSave(writeSave(done)), done);
  assert.equal(readSave('{"weapon":"lance_astre"}').weapon, 'epee'); // jamais fabriquée
  assert.equal(readSave('{"weapon":"lance"}').weapon, 'lance'); // sauvegarde d'avant
});
