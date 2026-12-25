import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoss, hurtBoss, moveBoss } from '../src/boss.ts';
import { BEHEMOTH, VOUIVRE } from '../src/content/bosses.ts';
import { bruise, createWounds, seenWounds, tickWounds, woundFactor, woundNeed, woundView } from '../src/wound.ts';

const R = VOUIVRE.wound!;
const FULL = 1000;
const need = (w: ReturnType<typeof createWounds>, zone: string) => woundNeed(w, zone, FULL, R);

test('plaie : frapper la même zone l’ouvre, et les coups y font plus mal le temps prévu', () => {
  const w = createWounds();
  assert.equal(bruise(w, 'tête', need(w, 'tête') * 0.6, FULL, R), false);
  assert.equal(bruise(w, 'queue', need(w, 'queue') * 0.6, FULL, R), false, 'deux zones ne s’additionnent pas');
  assert.equal(woundFactor(w, 'tête', R), 1);
  assert.equal(bruise(w, 'tête', need(w, 'tête') * 0.5, FULL, R), true);
  assert.equal(woundFactor(w, 'tête', R), R.factor);
  assert.equal(woundFactor(w, 'queue', R), 1, 'seulement là');
  tickWounds(w, R.openMs - 1, R);
  assert.ok(w.open);
  tickWounds(w, 2, R);
  assert.equal(w.open, null);
});

test('plaie : une seule à la fois, et la même zone se rouvre moins facilement qu’une autre', () => {
  const w = createWounds();
  const first = need(w, 'tête');
  bruise(w, 'tête', first, FULL, R);
  assert.equal(bruise(w, 'queue', 10 * FULL, FULL, R), false);
  tickWounds(w, R.openMs + 1, R);
  assert.ok(Math.abs(need(w, 'tête') / first - 1 - R.growth) < 1e-9);
  assert.equal(need(w, 'queue'), R.share * FULL, 'sans cicatrice');
  assert.equal(bruise(w, 'tête', first, FULL, R), false);
  assert.equal(bruise(w, 'queue', first, FULL, R), true);
});

test('plaie : une zone délaissée se remet', () => {
  const w = createWounds();
  bruise(w, 'tête', need(w, 'tête') * 0.9, FULL, R);
  tickWounds(w, R.holdMs, R);
  assert.ok(Math.abs(woundView(w).sore - 0.9) < 1e-9, 'pas tout de suite');
  for (let t = 0; t < R.fadeMs; t += 100) tickWounds(w, 100, R);
  assert.equal(woundView(w).sore, 0);
});

test('plaie : la page qui suit le serveur montre et compte la même chose', () => {
  const w = createWounds();
  bruise(w, 'ailes', need(w, 'ailes') * 0.5, FULL, R);
  assert.deepEqual(woundView(seenWounds(woundView(w))), woundView(w));
  bruise(w, 'ailes', need(w, 'ailes'), FULL, R);
  assert.deepEqual(woundView(seenWounds(woundView(w))), woundView(w));
  assert.equal(woundFactor(seenWounds(woundView(w)), 'ailes', R), R.factor);
  assert.deepEqual(woundView(seenWounds(woundView(createWounds()))), woundView(createWounds()));
});

test('plaie sur le monstre : la Vouivre s’ouvre et se referme, même étourdie ; le Béhémoth n’en a pas', () => {
  const prey = [{ id: 1, x: 0, y: 9, alive: true }];
  const b = createBoss(VOUIVRE, 1);
  hurtBoss(b, Math.ceil(woundNeed(b.wounds, 'corps', b.full, R)), 1, { part: 'corps', back: false });
  assert.equal(b.wounds.open?.zone, 'corps');
  Object.assign(b.stagger, { left: 5000, whole: 5000 });
  for (let t = 0; t <= R.openMs + 100; t += 1000 / 60) moveBoss(b, prey, 1000 / 60);
  assert.equal(b.wounds.open, null);
  const other = createBoss(BEHEMOTH, 1);
  hurtBoss(other, other.full / 2, 1, { part: 'corps', back: false });
  assert.equal(other.wounds.open, null);
});
