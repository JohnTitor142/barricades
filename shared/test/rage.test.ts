// La Vouivre enrage par moments (trois seuils de points de vie), puis s'épuise : pauses plus courtes et enchaînements, mais des signaux inchangés.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Boss, beginAttack, clipTime, createBoss, enrage, hurtBoss, moveBoss, paced, pauseOf, tickAttack } from '../src/boss.ts';
import { BEHEMOTH, VOUIVRE } from '../src/content/bosses.ts';
import { FELLED } from '../src/content/weapon.ts';

const T = 1000 / 60;
const RAGE = VOUIVRE.rage!;
const at = (d: number, angle = 0) => ({ id: 0, x: d * Math.sin(angle), y: d * Math.cos(angle), alive: true });
const ready = (seed: number, sheet = VOUIVRE): Boss => Object.assign(createBoss(sheet, seed), { x: 0, y: 0, cooldown: 0 });
const angry = (seed: number): Boss => { const b = ready(seed); enrage(b); return b; };
const doing = (b: Boss): string | undefined => b.attack?.id;
const named = (id: string) => VOUIVRE.attacks.find((a) => a.id === id)!;

/** Il combat une cible à 9 m pendant `ms`. Rend ses cris de rage. */
function live(b: Boss, ms: number): number {
  let cries = 0;
  for (let t = 0; t < ms; t += T) {
    const { serial } = b;
    moveBoss(b, [at(9)], T);
    if (b.serial !== serial && doing(b) === RAGE.cry) cries++;
    tickAttack(b, T, [at(9)]);
  }
  return cries;
}

test('rage : au premier seuil, après son coup en cours, pour un temps, puis la fatigue, puis le calme', () => {
  const b = ready(4);
  hurtBoss(b, b.full * (1 - RAGE.below[0]) - 1, 0);
  assert.equal(live(b, 20_000), 0, 'au-dessus du seuil, elle reste calme');
  while (!b.attack) moveBoss(b, [at(9)], T);
  const id = doing(b);
  hurtBoss(b, 1, 0);
  assert.equal(doing(b), id, 'elle finit son coup');
  while (b.attack) tickAttack(b, T, [at(9)]);
  moveBoss(b, [at(9)], T);
  assert.deepEqual([doing(b), b.rage], [RAGE.cry, true]);
  assert.equal(live(b, RAGE.ms - 500), 0);
  assert.deepEqual([b.rage, b.tired], [true, false]);
  live(b, 1000);
  assert.deepEqual([b.rage, b.tired], [false, true], 'la rage retombe en fatigue');
  assert.ok(pauseOf(b) > pauseOf(ready(1)), 'épuisée, elle laisse de longues ouvertures');
  live(b, RAGE.tired.ms);
  assert.deepEqual([b.rage, b.tired], [false, false], 'puis elle se reprend');
  assert.equal(live(b, 60_000), 0, 'le même seuil ne sert qu’une fois');
});

test('rage : une par seuil ; deux seuils passés d’un coup n’en font qu’une, et un seuil passé en rage attend la fin de la fatigue', () => {
  const b = ready(4);
  let cries = 0;
  for (const below of RAGE.below) { hurtBoss(b, Math.ceil(b.hp - below * b.full), 0); b.stagger.left = 0; cries += live(b, 70_000); }
  assert.equal(cries, RAGE.below.length);
  const hurried = ready(4);
  hurtBoss(hurried, Math.ceil(hurried.full * (1 - RAGE.below[1])), 0);
  hurried.stagger.left = 0;
  assert.equal(live(hurried, 90_000), 1);
  const pressed = ready(4);
  hurtBoss(pressed, Math.ceil(pressed.full * (1 - RAGE.below[0])), 0);
  pressed.stagger.left = 0;
  live(pressed, 5000);
  hurtBoss(pressed, Math.ceil(pressed.hp - RAGE.below[1] * pressed.full), 0);
  pressed.stagger.left = 0;
  assert.equal(live(pressed, RAGE.ms + RAGE.tired.ms - 7000), 0);
  assert.equal(live(pressed, 15_000), 1);
});

test('rage : étourdie, elle attend d’être debout ; morte, elle ne crie pas ; le Béhémoth n’enrage pas', () => {
  const b = ready(4);
  hurtBoss(b, b.full * 0.6, 0);
  b.stagger.left = b.stagger.whole = 1000;
  for (let t = 0; t < 900; t += T) moveBoss(b, [at(9)], T);
  assert.equal(b.rage, false);
  for (let t = 0; t < 300; t += T) moveBoss(b, [at(9)], T);
  assert.equal(b.rage, true);
  const dead = ready(4);
  hurtBoss(dead, dead.full, 0);
  for (let t = 0; t < 3000; t += T) moveBoss(dead, [at(9)], T);
  assert.equal(dead.rage, false);
  const colossus = ready(4, BEHEMOTH);
  hurtBoss(colossus, colossus.full * 0.9, 0);
  for (let t = 0; t < 20_000; t += T) { moveBoss(colossus, [at(16)], T); tickAttack(colossus, T, [at(16)]); }
  assert.equal(colossus.rage, false);
});

test('rage : seul le repos raccourcit, jamais la préparation ni le coup', () => {
  for (const attack of VOUIVRE.attacks) for (const keep of [RAGE.calm, 0]) {
    const quick = paced(attack, keep);
    assert.equal(quick, paced(attack, keep), 'toujours le même objet');
    if (!attack.rest) { assert.equal(quick, attack); continue; }
    assert.equal(quick.total, attack.total - attack.rest.ms * (1 - keep));
    assert.deepEqual([quick.active, quick.damage, quick.shoots], [attack.active, attack.damage, attack.shoots]);
    for (let t = 0; t <= attack.rest.at; t += 50) assert.equal(clipTime(quick, t), clipTime(attack, t));
    for (let t = T; t < quick.total; t += T) assert.ok(Math.abs(clipTime(quick, t) - clipTime(quick, t - T)) < 3 * T, attack.id);
    assert.equal(Math.round(clipTime(quick, quick.total)), attack.total - attack.rest.ms);
  }
  assert.ok(pauseOf(angry(1)) < pauseOf(ready(1)));
});

test('rage : elle enchaîne deux coups au plus, sans pause, et pas à chaque fois', () => {
  for (const [first, { to, chance }] of Object.entries(RAGE.chains)) {
    let chained = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const b = angry(seed * 7919);
      beginAttack(b, first);
      const { serial } = b;
      const me = at(first === 'gust' ? 11 : 8);
      while (b.serial === serial && b.attack) tickAttack(b, T, [me]);
      if (!b.attack) continue;
      chained++;
      assert.equal(b.attack.id, to);
      assert.ok(b.keep > 0, 'le deuxième coup laisse une ouverture');
      const second = b.serial;
      while (b.serial === second && b.attack) tickAttack(b, T, [me]);
      assert.equal(b.attack, null, 'jamais trois');
    }
    assert.ok(Math.abs(chained / 400 - chance) < 0.08, `${first} : ${chained} sur 400`);
  }
  const calm = ready(3);
  for (let i = 0; i < 100; i++) { beginAttack(calm, 'cleave'); while (calm.attack) assert.equal(tickAttack(calm, T, [at(8)]), Boolean(!calm.attack)); }
});

test('rage : trop loin, sans cible ou la queue tranchée, l’enchaînement est abandonné', () => {
  const after = (prey: ReturnType<typeof at>[], wear = 0): string | undefined => {
    const b = angry(1);
    beginAttack(b, 'cleave');
    Object.assign(b, { attack: paced(named('cleave'), 0), keep: 0 });
    b.wear.queue = wear;
    const { serial } = b;
    while (b.serial === serial && b.attack) tickAttack(b, T, prey);
    return b.attack?.id;
  };
  assert.equal(after([at(8)]), 'cleave');
  assert.equal(after([at(30)]), undefined);
  assert.equal(after([{ ...at(8), alive: false }]), undefined);
  assert.equal(after([at(12, 1)], 1), undefined);
});

test('rage : renversé par le premier coup, on est debout avec le temps de réagir avant le second', () => {
  for (const [first, { to }] of Object.entries(RAGE.chains)) {
    const a = paced(named(first), 0);
    const up = a.active.at(-1)![1] + FELLED.ms;
    assert.ok(a.total + named(to).active[0][0] >= up + 250, `${first} puis ${to}`);
  }
});
