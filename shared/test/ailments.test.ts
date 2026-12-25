import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Charge, ailingView, ailmentNeed, elementDamage } from '../src/ailments.ts';
import { type Boss, beginAttack, createBoss, helpless, hurtBoss, moveBoss, tickAttack, toughness } from '../src/boss.ts';
import { ARMS } from '../src/content/arsenal.ts';
import { BEHEMOTH, BOSSES, VOUIVRE } from '../src/content/bosses.ts';
import { AILMENTS, AILMENT_RULES, ELEMENTS, PARALYSIS_MS, POISON, SLEEP, type Ailment } from '../src/content/elements.ts';

const TICK = 1000 / 60;
const FAR = [{ id: 1, x: 0, y: 200, alive: true }];
const run = (b: Boss, ms: number) => { for (let t = 0; t < ms; t += TICK) moveBoss(b, FAR, TICK, false); };
/** Frappe avec cette arme jusqu'à ce que l'altération parte ; rend le nombre de coups. */
function until(b: Boss, charge: Charge, times = 1, hit = {}): number {
  for (let n = 1; n < 5000; n++) {
    hurtBoss(b, 0, 1, { part: 'corps', back: false, charge, ...hit });
    if ((b.ailing.times[charge.kind as Ailment] ?? 0) >= times) return n;
  }
  throw new Error('jamais');
}
const all = Object.keys(AILMENTS) as Ailment[];

test('chaque fiche de monstre dit ce que valent tous les éléments et toutes les altérations, et il a au moins une vraie faiblesse', () => {
  for (const b of Object.values(BOSSES)) {
    assert.deepEqual(Object.keys(b.weak).sort(), Object.keys(ELEMENTS).sort(), b.id);
    assert.deepEqual(Object.keys(b.frail).sort(), all.toSorted(), b.id);
    assert.ok(Math.max(...Object.values(b.weak)) >= 2, b.id);
  }
});

test('élément : ajouté au coup selon la faiblesse, sans dépendre de la force du coup ; un peu plus à la tête, et selon la charge à l’arc', () => {
  assert.equal(elementDamage(300, 3, false), 9);
  assert.equal(elementDamage(300, 0, true), 0);
  assert.ok(elementDamage(300, 1, false) < elementDamage(300, 2, false) && elementDamage(300, 2, false) < elementDamage(300, 3, false));
  assert.ok(elementDamage(300, 3, true) > elementDamage(300, 3, false));
  assert.ok(elementDamage(300, 3, false, 0) < elementDamage(300, 3, false, 3));
});

test('altération : un coup de lame sur trois environ la dépose, une flèche toujours', () => {
  const need = AILMENT_RULES.explosion.need * 1; // le Béhémoth y est très sensible
  const charge: Charge = { kind: 'explosion', value: 100 };
  const arrows = until(createBoss(BEHEMOTH, 3), charge, 1, { sure: true });
  assert.equal(arrows, need / 10);
  const blades = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => until(createBoss(BEHEMOTH, seed), charge)).reduce((a, b) => a + b) / 8;
  assert.ok(blades > 2 * arrows && blades < 4.2 * arrows, `${blades}`);
});

test('chaque fois en demande plus, jusqu’à un plafond ; moins il y est sensible, plus il en faut ; à zéro étoile, jamais', () => {
  for (const kind of all) {
    const b = createBoss(BEHEMOTH, 1);
    const needs = [0, 1, 2, 50, 51].map((n) => { b.ailing.times[kind] = n; return ailmentNeed(b.ailing, kind, 3); });
    assert.ok(needs[0] < needs[1] && needs[1] < needs[2] && needs[3] === needs[4] && needs[4] === AILMENT_RULES[kind].most, kind);
    assert.ok(ailmentNeed(b.ailing, kind, 1) > ailmentNeed(b.ailing, kind, 2));
    assert.equal(ailmentNeed(b.ailing, kind, 0), Infinity);
  }
});

test('poison : il perd la part prévue par ses étoiles, peu à peu, et la jauge ne remonte pas pendant ce temps', () => {
  const b = createBoss(BEHEMOTH, 1);
  const { ms, share } = POISON[BEHEMOTH.frail.poison];
  until(b, { kind: 'poison', value: 300 });
  const hp = b.hp;
  hurtBoss(b, 0, 1, { part: 'corps', back: false, charge: { kind: 'poison', value: 300 }, sure: true });
  assert.equal(b.ailing.gauges.poison, 0);
  run(b, ms / 2);
  assert.ok(b.hp < hp && b.ailing.poison > 0);
  run(b, ms / 2 + 100);
  assert.equal(b.ailing.poison, 0);
  assert.ok(Math.abs(hp - b.hp - share * b.full) < 0.15 * share * b.full, `${hp - b.hp}`);
});
test('poison : il peut l’achever', () => {
  const b = createBoss(BEHEMOTH, 1);
  until(b, { kind: 'poison', value: 300 });
  b.hp = 2;
  run(b, 3000);
  assert.equal(b.hp, 0);
});

test('paralysie : son attaque s’arrête, il ne bouge plus ni n’attaque, puis il repart', () => {
  const b = createBoss(BEHEMOTH, 1);
  beginAttack(b, 'slam');
  until(b, { kind: 'paralysie', value: 300 });
  assert.equal(b.attack, null);
  assert.ok(helpless(b));
  const at = [b.x, b.y, b.facing];
  for (let t = 0; t < PARALYSIS_MS - 200; t += TICK) { moveBoss(b, [{ id: 1, x: 3, y: 3, alive: true }], TICK); tickAttack(b, TICK, FAR); assert.equal(b.attack, null); }
  assert.deepEqual([b.x, b.y, b.facing], at);
  run(b, 400);
  assert.ok(!helpless(b));
});

test('sommeil : le coup qui le réveille fait double, les suivants non', () => {
  const b = createBoss(BEHEMOTH, 1);
  until(b, { kind: 'sommeil', value: 300 });
  const hp = b.hp;
  run(b, 1000);
  hurtBoss(b, 100, 1);
  assert.equal(b.hp, hp - 100 * SLEEP.wake);
  assert.ok(!helpless(b));
  hurtBoss(b, 100, 1);
  assert.equal(b.hp, hp - 100 * SLEEP.wake - 100);
});

test('explosion : dégâts fixes, qui abîment la partie touchée', () => {
  const b = createBoss(VOUIVRE, 1);
  const wear = b.wear.queue;
  until(b, { kind: 'explosion', value: 300 }, 1, { part: 'queue' });
  assert.ok(b.hp < b.full && b.wear.queue > wear);
});

test('en plein vol, rien ne le fige : ça attend qu’il se pose', () => {
  const b = createBoss(VOUIVRE, 1);
  beginAttack(b, 'dive');
  for (let t = 0; t < 1500; t += TICK) { moveBoss(b, FAR, TICK, false); tickAttack(b, TICK, FAR); }
  for (let n = 0; n < 400; n++) hurtBoss(b, 0, 1, { part: 'corps', back: false, charge: { kind: 'paralysie', value: 300 }, sure: true });
  assert.ok(!helpless(b));
  for (let t = 0; t < 5000 && !helpless(b); t += TICK) { moveBoss(b, FAR, TICK, false); tickAttack(b, TICK, FAR); }
  assert.ok(helpless(b) && !b.attack);
});

test('à plusieurs il en faut autant que ses points de vie ; la vue envoyée aux pages reste entre 0 et 1', () => {
  const b = createBoss(BEHEMOTH, 1, 4, 3);
  assert.equal(toughness(b), 3);
  hurtBoss(b, 0, 1, { part: 'corps', back: false, charge: { kind: 'poison', value: 500 }, sure: true });
  const { gauges: [[kind, share]] } = ailingView(b.ailing, (k) => b.sheet.frail[k], toughness(b));
  assert.ok(kind === 'poison' && share > 0 && share < 0.2);
});

test('les armes : au plus un élément ou une altération, connu, avec un chiffre rond', () => {
  for (const [id, { charge }] of Object.entries(ARMS)) if (charge) assert.ok((charge.kind in ELEMENTS || charge.kind in AILMENTS) && charge.value > 0 && charge.value % 10 === 0, id);
});
