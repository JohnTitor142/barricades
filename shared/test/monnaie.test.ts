import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEATHER, PIECES, kitOf } from '../src/content/armor.ts';
import { ARMS } from '../src/content/arsenal.ts';
import { BOSSES } from '../src/content/bosses.ts';
import { PAY, START_GOLD } from '../src/content/monnaie.ts';
import { MEALS } from '../src/content/repas.ts';
import { CHARMS } from '../src/content/trinkets.ts';
import { canMake, costOf, make, merge, order, priceOf, readSave, same, sourceOf, writeSave } from '../src/loot.ts';
import { payOf, record } from '../src/rank.ts';

const NEW = readSave(null);
const dearest = Math.max(...Object.values(MEALS).map((m) => m.price));
const goods = [ARMS, PIECES, CHARMS].flatMap((x) => Object.keys(x)).filter((id) => costOf(id));

test('écus : une seule victoire paie n’importe quel objet de ce monstre, et un repas', () => {
  for (const id of goods) {
    const pay = Math.max(...Object.keys(costOf(id)!).map((m) => PAY[BOSSES[sourceOf(m)].rank - 1]));
    assert.ok(priceOf(id) > 0 && priceOf(id) + dearest <= pay, `${id} : ${priceOf(id)} + ${dearest} pour ${pay}`);
  }
  assert.equal(priceOf('epee'), 0);
});

test('écus : une chasse paie selon le rang ; perdue, selon les dégâts faits, et bien moins', () => {
  assert.equal(record(NEW, { foe: 'crapaud', won: true, share: 1, ms: 1 }).gold, START_GOLD + 120);
  assert.equal(record(NEW, { foe: 'astre', won: true, share: 1, ms: 1 }).gold, START_GOLD + 360);
  assert.equal(payOf({ foe: 'crapaud', won: false, share: 0.5 }), 18);
  assert.equal(payOf({ foe: 'crapaud', won: false, share: 0 }), 0);
  assert.equal(payOf({ foe: 'crapaud', won: false, share: 7 }), 36);
});

test('écus : sans eux on ne fabrique pas, même avec les matériaux', () => {
  const s = { ...NEW, bag: { cuir: 9 }, gold: priceOf('epee_behemoth') - 1 };
  assert.ok(!canMake(s, 'epee_behemoth'));
  assert.equal(make(s, 'epee_behemoth'), s);
  assert.equal(make({ ...s, gold: s.gold + 1 }, 'epee_behemoth').gold, 0);
});

test('repas : chacun aide un peu, et change vraiment ce qu’il annonce', () => {
  const plain = kitOf(LEATHER);
  const seen = new Set<string>();
  for (const [id, meal] of Object.entries(MEALS)) {
    const kit = kitOf(LEATHER);
    meal.gives(kit);
    const changed = (Object.keys(kit) as (keyof typeof kit)[]).filter((k) => JSON.stringify(kit[k]) !== JSON.stringify(plain[k]));
    assert.equal(changed.length, 1, id);
    seen.add(changed[0]);
  }
  assert.equal(seen.size, Object.keys(MEALS).length, 'deux repas ne font pas la même chose');
});

test('repas : payé une fois, un seul à la fois, digéré après la chasse', () => {
  const fed = order(NEW, 'ragout');
  assert.deepEqual([fed.meal, fed.gold], ['ragout', START_GOLD - 30]);
  assert.equal(order(fed, 'ragout'), fed, 'pas payé deux fois');
  assert.deepEqual([order(fed, 'soupe').meal, order(fed, 'soupe').gold], ['soupe', 0], 'remplacé, pas remboursé');
  assert.equal(order({ ...NEW, gold: 29 }, 'soupe').meal, null);
  for (const won of [true, false]) assert.equal(record(fed, { foe: 'crapaud', won, share: 1, ms: 1 }).meal, null);
  assert.ok(same(readSave(writeSave(fed)), fed) && !same(fed, { ...fed, meal: null }) && !same(fed, { ...fed, gold: 1 }));
});

test('écus : une sauvegarde d’avant reçoit la prime de ses victoires ; abîmée, elle reste lisible', () => {
  const old = (save: object) => readSave(JSON.stringify({ v: 1, xp: 0, ...save }));
  assert.equal(old({ kills: { crapaud: 2, astre: 1 } }).gold, START_GOLD + 2 * 120 + 360);
  assert.equal(old({ kills: { crapaud: 2 }, gold: 0 }).gold, 0, 'dépensé : on ne le rend pas');
  assert.deepEqual([old({ gold: -5 }).gold, old({ gold: 'x' }).gold, old({ gold: 1e9 }).gold], [START_GOLD, START_GOLD, 99_999]);
  assert.equal(old({ meal: 'toString' }).meal, null);
});

test('écus : deux appareils, les gains et les dépenses des deux comptent', () => {
  const base = { ...NEW, gold: 200 };
  const all = merge(base, order(base, 'soupe'), { ...base, gold: 320 });
  assert.deepEqual([all.gold, all.meal], [290, 'soupe']);
  assert.equal(merge(base, { ...base, gold: 0 }, { ...base, gold: 50 }).gold, 0, 'jamais négatif');
});
