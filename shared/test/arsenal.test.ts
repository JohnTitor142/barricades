import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARMS, POWERS } from '../src/content/arsenal.ts';
import { LEATHER, kitOf } from '../src/content/armor.ts';
import { BOSSES, HUNTED } from '../src/content/bosses.ts';
import { MATERIALS } from '../src/content/materials.ts';
import { MONSTRES } from '../src/content/monstres/index.ts';
import { WEAPONS } from '../src/content/weapons.ts';
import { type Save, canMake, comingSoon, gemsOf, make, owns, readSave, wear, writeSave } from '../src/loot.ts';
import { blade, createSlayer, nock, noInput, stepSlayer } from '../src/slayer.ts';

const NEW = readSave(null);
const kinds = Object.keys(WEAPONS);
const monsters = MONSTRES.map((m) => m.sheet).filter((s) => !['long', 'astre'].includes(s.id)); // ces deux-là ont leur niveau dans la grille
/** Les armes tirées d'un seul des nouveaux monstres : elles ne suivent pas la grille. */
const PRIZES = Object.keys(ARMS).filter((id) => monsters.some((m) => id === `${ARMS[id].kind}_${m.id}`));

test('chaque type a une arme par niveau, de plus en plus forte, et la première est offerte', () => {
  for (const kind of kinds) {
    const line = Object.entries(ARMS).filter(([id, a]) => a.kind === kind && !PRIZES.includes(id));
    assert.deepEqual(line.map(([, a]) => a.level), [1, 2, 3, 4, 5]);
    assert.deepEqual(line.map(([, a]) => a.power), POWERS);
    assert.deepEqual(line.map(([id]) => owns(NEW, id)), [true, false, false, false, false]);
    assert.equal(line[0][0], kind); // les sauvegardes d'avant portent le nom du type
  }
  assert.ok(POWERS.every((p, i) => !i || p - POWERS[i - 1] >= (i > 1 ? POWERS[i - 1] - POWERS[i - 2] : 0) - 1e-9));
});

test('recettes : tout matériau existe ; ceux « à venir » ne tombent de personne, les autres si', () => {
  const dropped = new Set(HUNTED.map((id) => BOSSES[id]).flatMap((b) => [b.trophy, ...b.parts.map((p) => p.gives), ...gemsOf(b).map((gem) => ({ [gem]: 1 }))]).flatMap(Object.keys));
  for (const [id, m] of Object.entries(MATERIALS)) assert.equal(dropped.has(id), !m.soon, id);
  for (const [id, a] of Object.entries(ARMS)) {
    for (const [m, n] of Object.entries(a.cost ?? {})) assert.ok(MATERIALS[m] && n > 0, id);
    assert.equal(comingSoon(id), Object.keys(a.cost ?? {}).some((m) => MATERIALS[m].soon), id);
  }
});

test('armes de monstre : chacune demande des parties cassées du sien, et aucune ne vaut mieux que toutes les autres', () => {
  for (const id of PRIZES) {
    const { kind, cost, power, charge, level } = ARMS[id];
    const sheet = monsters.find((m) => id === `${kind}_${m.id}`)!;
    const broken = sheet.parts.map((p) => Object.keys(p.gives)[0]);
    assert.ok(broken.some((m) => cost![m]) && cost![Object.keys(sheet.trophy)[0]], `${id} : son trophée et une partie cassée`);
    assert.ok(Object.keys(cost!).every((m) => m.startsWith(sheet.id)), id);
    // La force seule va avec les armes sans élément ; à rareté égale, les autres en ont un peu moins et le rattrapent ailleurs.
    assert.ok(charge ? power <= POWERS[level - 1] + 0.03 : power > POWERS[level - 1] + 0.08, `${id} : ${power}`);
  }
  for (const { id } of monsters) assert.ok(PRIZES.some((x) => x.endsWith(`_${id}`)), `${id} : aucune arme`);
  const kindsOf = new Set(PRIZES.map((id) => ARMS[id].charge?.kind ?? 'brut'));
  if (monsters.length > 20) assert.equal(kindsOf.size, 10, 'les cinq éléments, les quatre altérations, et le brut');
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
  const rich: Save = { ...NEW, bag: { cuir: 6 }, gold: 100, weapon: 'arc' };
  assert.equal(canMake(NEW, 'epee_behemoth'), false);
  assert.equal(wear(rich, 'epee_behemoth'), rich);
  const done = make(rich, 'epee_behemoth');
  assert.equal(done.gold, 10);
  assert.deepEqual([done.bag, done.made, done.weapon, done.worn], [{ cuir: 1 }, ['epee_behemoth'], 'epee_behemoth', LEATHER]);
  assert.equal(wear(done, 'lames').weapon, 'lames');
  assert.deepEqual(readSave(writeSave(done)), done);
  assert.equal(readSave('{"weapon":"lance_astre"}').weapon, 'epee'); // jamais fabriquée
  assert.equal(readSave('{"weapon":"lance"}').weapon, 'lance'); // sauvegarde d'avant
});
