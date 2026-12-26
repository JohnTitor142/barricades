import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEATHER, kitOf } from '../src/content/armor.ts';
import { MEALS, dishId, mealOf } from '../src/content/repas.ts';
import { FOODS, ofKind } from '../src/content/vivres.ts';
import { type Save, buy, cook, merge, readSave, same, writeSave } from '../src/loot.ts';

const NEW = readSave(null);
const dishes = ofKind('viande').flatMap((v) => ofKind('legume').flatMap((l) => ofKind('epice').map((e) => dishId(v, l, e))));
const eat = (id: string) => { const kit = kitOf(LEATHER); mealOf(id)!.gives(kit); return kit; };
const plain = kitOf(LEATHER);
/** Tout ce qu'un repas apporte, en un chiffre : le produit des gains. */
const worth = (id: string) => { const k = eat(id); return (k.power / plain.power) * (plain.taken / k.taken) * (k.stamina / plain.stamina) * (k.heal / plain.heal) * (plain.rest / k.rest); };

test('cuisine : 36 plats, tous différents, au prix d’un repas de la taverne au plus', () => {
  assert.equal(dishes.length, 36);
  assert.equal(new Set(dishes.map((id) => mealOf(id)!.name)).size, 36);
  const mixed = dishes.filter((id) => { const [v, l] = id.split('+'); return FOODS[v].gives![0] !== FOODS[l].gives![0]; }); // le même effet deux fois : deux épices peuvent tomber sur le même total
  assert.equal(new Set(mixed.map((id) => JSON.stringify(eat(id)))).size, 30, 'aucun doublon : chaque choix compte');
  const dearest = Math.max(...Object.values(MEALS).map((m) => m.price));
  for (const id of dishes) assert.ok(mealOf(id)!.price <= dearest, id); // la règle des primes (monnaie.test.ts) vaut donc aussi pour eux
});

test('cuisine : un plat vaut mieux que le repas de la taverne du même effet, sans excès', () => {
  for (const id of dishes) for (const stat of ['power', 'stamina', 'taken', 'heal'] as const) {
    const [viande] = id.split('+');
    if (({ power: 'rouge', stamina: 'volaille', taken: 'reptile', heal: 'carapace' })[stat] !== viande) continue;
    const served = eat({ power: 'ragout', stamina: 'brochette', taken: 'tourte', heal: 'soupe' }[stat]);
    assert.ok(stat === 'taken' ? eat(id).taken < served.taken : eat(id)[stat] > served[stat], id);
  }
  for (const id of dishes) { const k = eat(id); assert.ok(k.power <= 1.1 && k.taken >= plain.taken * 0.8 && worth(id) < 1.6, `${id} ${worth(id)}`); }
});

test('cuisine : l’épice renforce ce qu’elle dit ; deux fois le même effet s’additionne', () => {
  assert.equal(mealOf('rouge+chou+piment')!.help, '+9 % d’attaque, 4 % de dégâts reçus en moins');
  assert.equal(mealOf('rouge+chou+thym')!.help, '+6 % d’attaque, 8 % de dégâts reçus en moins');
  assert.equal(mealOf('volaille+carotte+thym')!.help, '+34 d’endurance');
  assert.equal(eat('volaille+carotte+thym').stamina, plain.stamina + 34);
  for (const bad of ['', 'rouge', 'rouge+chou', 'chou+rouge+sel', 'rouge+chou+sel+sel', 'rouge+chou+toString', 'rouge+chou+chou']) assert.equal(mealOf(bad), null, bad);
});

test('cuisine : acheter se paie, cuisiner prend un de chaque et remplace le repas', () => {
  let s: Save = { ...NEW, gold: 45, food: { rouge: 2 } };
  assert.equal(cook(s, 'rouge', 'chou', 'sel'), s, 'rien au garde-manger');
  s = buy(buy(s, 'chou'), 'sel');
  assert.deepEqual([s.gold, s.grocery], [15, { chou: 1, sel: 1 }]);
  assert.equal(buy(s, 'thym'), s, 'trop cher');
  assert.equal(buy(s, 'rouge'), s, 'la viande ne se vend pas');
  const fed = cook({ ...s, meal: 'soupe' }, 'rouge', 'chou', 'sel');
  assert.deepEqual([fed.meal, fed.food, fed.grocery, fed.gold], ['rouge+chou+sel', { rouge: 1 }, {}, 15]);
  const rich = { ...fed, grocery: { chou: 1, sel: 1 } };
  assert.equal(cook(rich, 'rouge', 'chou', 'sel'), rich, 'déjà servi : rien de gâché');
  assert.ok(same(readSave(writeSave(fed)), fed));
  assert.deepEqual(readSave('{"food":{"chou":2},"grocery":{"rouge":2,"thym":1}}'), { ...NEW, grocery: { thym: 1 } }, 'chacun à sa place');
  assert.deepEqual(merge(s, fed, buy({ ...s, gold: 60 }, 'chou')).grocery, { chou: 1 });
});
