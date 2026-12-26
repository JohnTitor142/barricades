import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beginAttack, beginDuel, createBoss, hurtBoss, moveBoss, parry, settleDuel, tickAttack } from '../src/boss.ts';
import { BEHEMOTH, VOUIVRE } from '../src/content/bosses.ts';
import { bruise, createWounds, seenWounds, tickWounds, woundFactor, woundNeed, woundView } from '../src/wound.ts';

const R = VOUIVRE.wound!;
const FULL = 1000;
const T = 1000 / 60;
const need = (w: ReturnType<typeof createWounds>, zone: string) => woundNeed(w, zone, FULL, R);

test('plaie : frapper la même zone l’ouvre, et les coups y font plus mal le temps prévu', () => {
  const w = createWounds();
  assert.equal(bruise(w, 'tête', need(w, 'tête') * 0.6, FULL, R), null);
  assert.equal(bruise(w, 'queue', need(w, 'queue') * 0.6, FULL, R), null, 'deux zones ne s’additionnent pas');
  assert.equal(woundFactor(w, 'tête', R), 1);
  assert.equal(bruise(w, 'tête', need(w, 'tête') * 0.5, FULL, R), 'opened');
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
  assert.equal(bruise(w, 'queue', 10 * FULL, FULL, R), null);
  tickWounds(w, R.openMs + 1, R);
  assert.ok(Math.abs(need(w, 'tête') / first - 1 - R.growth) < 1e-9);
  assert.equal(need(w, 'queue'), R.share * FULL, 'sans cicatrice');
  assert.equal(bruise(w, 'tête', first, FULL, R), null);
  assert.equal(bruise(w, 'queue', first, FULL, R), 'opened');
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
  bruise(w, 'ailes', R.solid * FULL * 0.25, FULL, R);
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

test('plaie : les coups ordinaires l’usent jusqu’à la refermer, ailleurs ils n’y font rien', () => {
  const w = createWounds();
  bruise(w, 'tête', need(w, 'tête'), FULL, R);
  assert.equal(bruise(w, 'corps', FULL, FULL, R), null);
  assert.equal(bruise(w, 'corps', FULL, FULL, R, true), null, 'une Rupture à côté non plus');
  assert.equal(bruise(w, 'tête', R.solid * FULL * 0.6, FULL, R), null);
  assert.ok(Math.abs(woundView(w).sore - 0.4) < 1e-9);
  assert.equal(bruise(w, 'tête', R.solid * FULL * 0.6, FULL, R), 'closed');
  assert.equal(w.open, null);
});

test('Rupture sur la plaie : elle éclate, abîme la partie, et il chancelle, attaque coupée', () => {
  const b = createBoss(VOUIVRE, 1);
  hurtBoss(b, Math.ceil(woundNeed(b.wounds, 'queue', b.full, R)), 1, { part: 'queue', back: false });
  beginAttack(b, 'bite');
  const worn = b.wear.queue;
  assert.ok(woundFactor(b.wounds, 'queue', R, true) > 4 * R.factor);
  assert.equal(hurtBoss(b, 10, 1, { part: 'queue', back: false, burst: true }), true);
  assert.ok(b.wear.queue > worn + R.tear || b.wear.queue === 1);
  assert.ok(!b.attack && !b.wounds.open);
  let ms = 0;
  for (; ms < 9000 && (b.reel || b.stagger.left); ms += T) moveBoss(b, [{ id: 1, x: 0, y: 9, alive: true }], T);
  assert.ok(ms >= R.reelMs - T, `${ms} ms`);
});

test('garde parfaite : elle repousse le monstre et coupe son attaque, à chaque fois', () => {
  for (const sheet of [VOUIVRE, BEHEMOTH]) {
    const b = createBoss(sheet, 1);
    const id = sheet.attacks.find((a) => a.active.length && !a.flight && !a.steady)!.id;
    for (let i = 0; i < 5; i++) {
      beginAttack(b, id);
      const y = b.y;
      const rest = b.attack!.total - b.attack!.active.at(-1)![1];
      assert.equal(parry(b, b.x, b.y + 8), true);
      assert.equal(b.attack, null);
      let ms = 0;
      for (; b.reel; ms += T) moveBoss(b, [{ id: 1, x: b.x, y: b.y + 8, alive: true }], T);
      assert.ok(ms >= sheet.parry.ms && ms > rest + 400, `${ms} ms : plus long que le repos perdu`);
      assert.ok(Math.abs(y - b.y - sheet.parry.push) < 0.05, `${y - b.y} m`);
    }
  }
});

test('garde parfaite : ni un jet de flammes, ni un piqué, ni un cri ne se repoussent', () => {
  const b = createBoss(VOUIVRE, 1);
  assert.equal(parry(b, 0, 9), false);
  for (const [id, time] of [['breath', 1500], ['dive', 2390], ['fury', 900]] as const) {
    beginAttack(b, id);
    b.time = time;
    assert.equal(parry(b, 0, 9), false, id);
    assert.equal(b.attack?.id, id);
  }
});

test('duel de force : l’attaque se fige et il fait face ; vaincu, il est renversé, vainqueur, il reprend sa chasse', () => {
  const prey = [{ id: 1, x: 9, y: 0, alive: true }];
  for (const won of [true, false]) {
    const b = createBoss(VOUIVRE, 1);
    assert.equal(beginDuel(b, 1), false, 'il n’attaque pas');
    beginAttack(b, 'bite');
    b.time = 700;
    assert.equal(beginDuel(b, 1), true);
    assert.equal(beginDuel(b, 2), false, 'un seul à la fois');
    for (let t = 0; t < 1000; t += T) { moveBoss(b, prey, T); tickAttack(b, T, prey); }
    assert.equal(b.time, 700);
    assert.ok(Math.abs(b.facing - Math.atan2(9 - b.x, -b.y)) < 0.01);
    assert.equal(settleDuel(b, 2, true), false, 'ce n’est pas le sien');
    assert.equal(settleDuel(b, 1, won), true);
    assert.deepEqual([b.attack, b.duel, b.duels, b.stagger.left > 2500, b.stagger.stuns], [null, null, Number(won), won, 0]);
  }
});

test('duel de force : si son chasseur disparaît, ou si un autre renverse le monstre, il ne reste pas figé', () => {
  const b = createBoss(VOUIVRE, 1);
  beginAttack(b, 'bite');
  beginDuel(b, 1);
  for (let t = 0; t < 7000 && b.duel; t += T) moveBoss(b, [], T);
  assert.deepEqual([b.duel, b.attack, b.duels], [null, null, 0]);
  beginAttack(b, 'bite');
  beginDuel(b, 1);
  b.stagger.buildup = 1e6;
  assert.equal(hurtBoss(b, 10, 2, { part: 'tête', back: false }), true);
  assert.equal(b.duel, null);
});
