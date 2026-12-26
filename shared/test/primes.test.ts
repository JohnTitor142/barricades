import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOSSES } from '../src/content/bosses.ts';
import { MATERIALS, gemOf } from '../src/content/materials.ts';
import { PAY } from '../src/content/monnaie.ts';
import { type Save, merge, readSave, same, writeSave } from '../src/loot.ts';
import { BOARD, ORDERS, deliver, pin, ready, refuse } from '../src/primes.ts';
import { openFoes, record } from '../src/rank.ts';

const NEW = readSave(null);
const win = (s: Save, ms = 60_000) => record(s, { foe: 'crapaud', won: true, share: 1, ms });

test('commandes : chaque monstre en a, jamais une gemme, et ça ne paie pas plus qu’une victoire', () => {
  assert.deepEqual([...new Set(Object.values(ORDERS).map((o) => o.foe))].sort(), Object.keys(BOSSES).sort());
  for (const [id, { foe, n, pay }] of Object.entries(ORDERS)) {
    assert.ok(MATERIALS[id] && id !== gemOf(foe) && n >= 2 && n <= 4, id);
    assert.ok(pay > 0 && pay < PAY[BOSSES[foe].rank - 1], id);
  }
});

test('commandes : trois monstres différents, tous ouverts ; à la longue, toutes sortent', () => {
  const seen = new Set<string>();
  for (const open of [openFoes(NEW), Object.keys(BOSSES)]) for (let seed = 0; seed < 2000; seed++) {
    const held = pin([], open, seed);
    const foes = held.map((m) => ORDERS[m!].foe);
    assert.ok(held.length === BOARD && new Set(foes).size === BOARD && foes.every((f) => open.includes(f)), `${held}`);
    for (const m of held) seen.add(m!);
  }
  assert.equal(seen.size, Object.keys(ORDERS).length);
});

test('commandes : livrer rend les parties et paie une fois ; la place ne se remplit qu’après une victoire', () => {
  const s: Save = { ...NEW, gold: 0, orders: ['crapaud_nenuphar', 'minotaure_corne', 'cuir'], bag: { crapaud_nenuphar: 4, minotaure_corne: 2 } };
  assert.ok(ready(s, 'crapaud_nenuphar') && !ready(s, 'minotaure_corne'));
  assert.equal(deliver(s, 'minotaure_corne'), s, 'il en manque une');
  assert.equal(deliver({ ...s, bag: { corne: 9 } }, 'corne').gold, 0, 'pas commandé');
  const paid = deliver(s, 'crapaud_nenuphar');
  assert.deepEqual([paid.gold, paid.bag, paid.orders], [100, { crapaud_nenuphar: 1, minotaure_corne: 2 }, [null, 'minotaure_corne', 'cuir']]);
  assert.equal(deliver(paid, 'crapaud_nenuphar'), paid);
  assert.deepEqual(refuse(paid, 'cuir').orders, [null, 'minotaure_corne', null]);
  assert.deepEqual(record(paid, { foe: 'crapaud', won: false, share: 1, ms: 1 }).orders, paid.orders, 'une défaite n’apporte rien');
  const next = win(paid);
  assert.deepEqual(next.orders.slice(1), ['minotaure_corne', 'cuir'], 'les autres attendent');
  assert.ok(next.orders[0]);
});

test('commandes : personnelles, gardées, et une sauvegarde d’avant en reçoit trois, toujours les mêmes', () => {
  const old = '{"xp":800,"kills":{"vouivre":3}}';
  assert.deepEqual(readSave(old).orders, readSave(old).orders);
  assert.ok(readSave(old).orders.every(Boolean) && NEW.orders.every(Boolean));
  assert.notDeepEqual(readSave(old).orders, NEW.orders);
  const empty = { ...NEW, orders: [null, 'cuir', null] };
  assert.ok(same(readSave(writeSave(empty)), empty), 'une place vide reste vide');
  assert.deepEqual(readSave('{"orders":["cuir","cuir","vouivre_gemme",3]}').orders, ['cuir', null, null]);
  assert.notDeepEqual(win({ ...NEW, orders: [null, null, null] }, 61_234).orders, win({ ...NEW, orders: [null, null, null] }, 75_801).orders);
  const mine = deliver({ ...empty, bag: { cuir: 4 } }, 'cuir');
  assert.deepEqual(merge({ ...empty, bag: { cuir: 4 } }, mine, { ...empty, bag: { cuir: 4, corne: 1 } }), { ...mine, bag: { corne: 1 } });
});
