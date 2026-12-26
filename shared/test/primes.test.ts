import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOSSES } from '../src/content/bosses.ts';
import { MATERIALS, gemOf } from '../src/content/materials.ts';
import { PAY } from '../src/content/monnaie.ts';
import { type Save, merge, readSave, same, writeSave } from '../src/loot.ts';
import { BOARD, NO_ORDERS, ORDERS, daily, deliver, pending, ready, swap, swapPrice } from '../src/primes.ts';
import { openFoes, record } from '../src/rank.ts';

const NEW = readSave(null);
const ALL = Object.keys(BOSSES);
const LIST = ['crapaud_nenuphar', 'minotaure_corne', 'cuir', 'cocatrix_crete', 'cocatrix_queue', 'minotaure_hache'];
const S: Save = { ...NEW, gold: 100, orders: { day: 7, list: LIST, done: [], swaps: 0 }, bag: { crapaud_nenuphar: 4, minotaure_corne: 2 } };

test('commandes : chaque monstre en a, jamais une gemme, et ça paie moins qu’une victoire', () => {
  assert.deepEqual([...new Set(Object.values(ORDERS).map((o) => o.foe))].sort(), [...ALL].sort());
  for (const [id, { foe, n, pay }] of Object.entries(ORDERS)) {
    assert.ok(MATERIALS[id] && id !== gemOf(foe) && n >= 2 && n <= 4, id);
    assert.ok(pay > 0 && pay < PAY[BOSSES[foe].rank - 1], id);
  }
});

test('commandes : six par jour, sans doublon, sur des monstres ouverts, aussi variés que possible ; à la longue, toutes sortent', () => {
  const seen = new Set<string>();
  for (const open of [openFoes(NEW), ALL]) for (let seed = 0; seed < 2000; seed++) {
    const { list } = daily(NEW, 1, open, seed).orders;
    const foes = new Set(list.map((m) => ORDERS[m].foe));
    assert.ok(new Set(list).size === BOARD && foes.size === Math.min(BOARD, open.length) && [...foes].every((f) => open.includes(f)), `${list}`);
    for (const m of list) seen.add(m);
  }
  assert.equal(seen.size, Object.keys(ORDERS).length);
});

test('commandes : livrer rend les parties et paie une fois ; rien ne revient avant le lendemain', () => {
  assert.ok(ready(S, 'crapaud_nenuphar') && !ready(S, 'minotaure_corne'));
  assert.equal(deliver(S, 'minotaure_corne'), S, 'il en manque une');
  const paid = deliver(S, 'crapaud_nenuphar');
  assert.deepEqual([paid.gold, paid.bag, pending(paid)], [200, { crapaud_nenuphar: 1, minotaure_corne: 2 }, LIST.slice(1)]);
  const full = { ...paid, bag: { crapaud_nenuphar: 9, corne: 9 } };
  assert.equal(deliver(full, 'crapaud_nenuphar'), full, 'déjà livrée');
  assert.equal(deliver(full, 'corne'), full, 'pas commandée');
  assert.deepEqual(record(paid, { foe: 'crapaud', won: true, share: 1, ms: 1 }).orders, paid.orders, 'une victoire n’en ramène pas');
  assert.equal(daily(paid, 7, ALL, 3), paid, 'même jour');
  const next = daily({ ...paid, orders: { ...paid.orders, swaps: 4 } }, 8, ALL, 3);
  assert.deepEqual([next.orders.day, pending(next).length, swapPrice(next)], [8, BOARD, 10]);
});

test('commandes : en changer une coûte 10 écus, puis 20, 30… ; ni la même, ni une déjà livrée', () => {
  let s = deliver(S, 'crapaud_nenuphar'); // 200 écus
  const start = openFoes(NEW);
  assert.equal(swap(s, 'crapaud_nenuphar', start, 1), s, 'livrée : on ne la change pas');
  const costs: number[] = [];
  for (let i = 0; i < 10; i++) {
    const [old] = pending(s);
    const next = swap(s, old, start, i);
    if (next === s) break;
    costs.push(s.gold - next.gold);
    assert.ok(!next.orders.list.includes(old) && new Set(next.orders.list).size === BOARD && next.orders.done.includes('crapaud_nenuphar') && !pending(next).includes('crapaud_nenuphar'));
    s = next;
  }
  assert.deepEqual([costs, s.gold], [[10, 20, 30, 40, 50], 50], 'le sixième coûte 60 : trop cher');
});

test('commandes : gardées telles quelles ; abîmées, elles sont retirées au sort', () => {
  const paid = deliver(S, 'crapaud_nenuphar');
  assert.ok(same(readSave(writeSave(paid)), paid) && !same(S, { ...S, orders: { ...S.orders, swaps: 1 } }));
  for (const bad of [undefined, null, 3, ['cuir'], { ...S.orders, day: -1 }, { ...S.orders, list: LIST.slice(1) }, { ...S.orders, list: [...LIST.slice(1), 'vouivre_gemme'] }, { ...S.orders, list: [...LIST.slice(1), 'cuir'] }]) assert.deepEqual(readSave(JSON.stringify({ orders: bad })).orders, NO_ORDERS);
  assert.deepEqual(readSave(JSON.stringify({ orders: { ...S.orders, done: ['cuir', 'corne', 4] } })).orders.done, ['cuir']);
});

test('commandes : deux appareils, une commande livrée quelque part l’est partout', () => {
  const rich = { ...S, bag: { crapaud_nenuphar: 3, minotaure_corne: 3 } };
  const all = merge(rich, deliver(rich, 'crapaud_nenuphar'), swap(deliver(rich, 'minotaure_corne'), 'cuir', openFoes(NEW), 1));
  assert.deepEqual([all.orders.done, all.orders.swaps, all.bag, all.gold], [['crapaud_nenuphar', 'minotaure_corne'], 1, {}, 100 + 100 + 100 - 10]);
  assert.ok(!all.orders.list.includes('cuir'));
  // Le matin, un second appareil tire un panneau tout neuf avant d'avoir lu le serveur : celui du serveur, déjà entamé, l'emporte.
  const yesterday = { ...S, orders: { ...S.orders, day: 6 } };
  const begun = deliver(S, 'crapaud_nenuphar');
  assert.deepEqual(merge(yesterday, daily(yesterday, 7, ALL, 9), begun).orders, begun.orders);
  assert.equal(merge(yesterday, daily(yesterday, 7, ALL, 9), yesterday).orders.day, 7);
});
