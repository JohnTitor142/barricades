import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoss, hurtBoss, isBroken } from '../src/boss.ts';
import { BARE, LEATHER, PIECES, kitOf } from '../src/content/armor.ts';
import { BOSSES, VOUIVRE } from '../src/content/bosses.ts';
import { SLOTS } from '../src/content/spells.ts';
import { MATERIALS } from '../src/content/materials.ts';
import { type Save, addLoot, canMake, claim, make, merge, owns, readSave, wear, writeSave } from '../src/loot.ts';

test('butin : chaque matériau existe, et peut s’obtenir si son monstre est là', () => {
  const given = Object.values(BOSSES).flatMap((s) => [s.trophy, ...s.parts.map((p) => p.gives)]);
  for (const loot of given) assert.ok(Object.values(loot).every((n) => n > 0) && Object.keys(loot).length > 0);
  assert.deepEqual([...new Set(given.flatMap((g) => Object.keys(g)))].sort(), Object.keys(MATERIALS).filter((id) => !MATERIALS[id].soon).sort());
});

test('butin : une partie cassée paie une seule fois, la victoire aussi', () => {
  const b = createBoss(VOUIVRE, 1);
  const paid = new Set<string>();
  const now = () => claim(VOUIVRE, (p) => isBroken(b, p), b.hp <= 0, paid);
  assert.deepEqual(now(), {});
  const queue = VOUIVRE.parts.find((p) => p.id === 'queue')!;
  hurtBoss(b, b.full * queue.share + 1, 1, { part: 'queue', back: false });
  assert.deepEqual(now(), queue.gives);
  assert.deepEqual(now(), {});
  // Le coup qui le tue casse aussi une partie : les deux comptent.
  b.hp = 10;
  b.wear.ailes = 0.999;
  hurtBoss(b, 50, 1, { part: 'ailes', back: false });
  assert.deepEqual(now(), addLoot(VOUIVRE.parts.find((p) => p.id === 'ailes')!.gives, VOUIVRE.trophy));
  assert.deepEqual(now(), {});
});

const NEW: Save = { bag: {}, made: [], worn: LEATHER, weapon: 'epee' };

test('armure : au départ du cuir, des bonus et aucun sort ; chaque pièce de monstre échange le bonus contre son sort', () => {
  assert.deepEqual(kitOf(LEATHER).spells, []);
  for (const slot of SLOTS) {
    const id = `vouivre_${slot}`;
    const full = kitOf({ casque: 'vouivre_casque', plastron: 'vouivre_plastron', bottes: 'vouivre_bottes' });
    assert.deepEqual(kitOf({ ...LEATHER, [slot]: id }).spells, [slot]);
    assert.deepEqual({ ...full, spells: [] }, BARE);
    assert.ok(Object.keys(PIECES[id].cost!).every((m) => Object.hasOwn(MATERIALS, m)));
  }
});

test('fabriquer : il faut tout, ça se paie une fois, et on peut remettre le cuir', () => {
  const poor = { ...NEW, bag: { corne: 2, ecaille: 1 } };
  assert.ok(!canMake(poor, 'vouivre_casque'));
  assert.equal(make(poor, 'vouivre_casque'), poor);
  assert.equal(wear(poor, 'vouivre_casque'), poor, 'pas à lui');
  const s = make({ ...NEW, bag: { corne: 2, ecaille: 3 } }, 'vouivre_casque');
  assert.deepEqual(s.bag, { ecaille: 1 });
  assert.equal(s.worn.casque, 'vouivre_casque');
  assert.ok(owns(s, 'vouivre_casque') && !canMake({ ...s, bag: { corne: 9, ecaille: 9 } }, 'vouivre_casque'));
  assert.equal(wear(s, 'cuir_casque').worn.casque, 'cuir_casque');
});

test('sauvegarde : gardée telle quelle ; abîmée ou inconnue, elle n’empêche rien', () => {
  const s = make({ ...NEW, bag: { corne: 3, ecaille: 3 } }, 'vouivre_casque');
  assert.deepEqual(readSave(writeSave(s)), s);
  for (const bad of [null, '', '{', '12', 'null', '[]', '{"v":1}', '{"bag":7,"made":3,"worn":"x"}', '{"made":[null,{},"toString","cuir_casque"],"worn":{"casque":"vouivre_casque","bottes":"cuir_casque","plastron":4}}', '{"weapon":"toString"}']) assert.deepEqual(readSave(bad), NEW, String(bad));
  assert.deepEqual(readSave('{"v":1,"bag":{"corne":2,"dague":4,"ecaille":-3,"cuir":"9","membrane":1.5,"toString":3}}').bag, { corne: 2 });
  assert.equal(addLoot({ corne: 998 }, { corne: 5 }).corne, 999);
});

test('deux appareils : les gains des deux sont gardés, rien n’est compté deux fois', () => {
  const base: Save = { ...NEW, bag: { corne: 2, ecaille: 3 } };
  const mine = make(base, 'vouivre_casque'); // ici : heaume fabriqué
  const theirs: Save = { ...base, bag: { corne: 2, ecaille: 6, cuir: 3 }, weapon: 'arc' }; // ailleurs : deux victoires, à l'arc
  assert.deepEqual(merge(base, mine, theirs), { bag: { ecaille: 4, cuir: 3 }, made: ['vouivre_casque'], worn: { ...LEATHER, casque: 'vouivre_casque' }, weapon: 'arc' });
  assert.deepEqual(merge(base, base, theirs), theirs, 'rien de neuf ici');
  assert.deepEqual(merge(base, mine, base), mine, 'rien de neuf là-bas');
  const both = merge(base, mine, make(base, 'vouivre_casque'));
  assert.deepEqual([both.bag, both.made], [{}, ['vouivre_casque']], 'fabriqué des deux côtés : une seule pièce, jamais de quantité négative');
});
