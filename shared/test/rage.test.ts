// La Vouivre enrage sous la moitié de ses points de vie : pauses plus courtes et enchaînements, mais des signaux inchangés.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Boss, beginAttack, clipTime, createBoss, hurtBoss, moveBoss, paced, pauseOf, tickAttack } from '../src/boss.ts';
import { BEHEMOTH, VOUIVRE } from '../src/content/bosses.ts';
import { FELLED } from '../src/content/weapon.ts';

const T = 1000 / 60;
const RAGE = VOUIVRE.rage!;
const at = (d: number, angle = 0) => ({ id: 0, x: d * Math.sin(angle), y: d * Math.cos(angle), alive: true });
const ready = (seed: number, sheet = VOUIVRE): Boss => Object.assign(createBoss(sheet, seed), { x: 0, y: 0, cooldown: 0 });
const angry = (seed: number): Boss => Object.assign(ready(seed), { rage: true });
const doing = (b: Boss): string | undefined => b.attack?.id;
const named = (id: string) => VOUIVRE.attacks.find((a) => a.id === id)!;

test('rage : à la moitié de ses points de vie, une seule fois, après son coup en cours', () => {
  const b = ready(4);
  hurtBoss(b, b.full * 0.5 - 1, 0);
  for (let t = 0; t < 20_000; t += T) { moveBoss(b, [at(9)], T); tickAttack(b, T, [at(9)]); }
  assert.equal(b.rage, false, 'au-dessus de la moitié, elle reste calme');
  while (!b.attack) moveBoss(b, [at(9)], T);
  const id = doing(b);
  hurtBoss(b, 1, 0);
  assert.equal(doing(b), id, 'elle finit son coup');
  while (b.attack) tickAttack(b, T, [at(9)]);
  moveBoss(b, [at(9)], T);
  assert.deepEqual([doing(b), b.rage], [RAGE.cry, true]);
  let cries = 0;
  for (let t = 0; t < 60_000; t += T) {
    const { serial } = b;
    moveBoss(b, [at(9)], T);
    if (b.serial !== serial && doing(b) === RAGE.cry) cries++;
    tickAttack(b, T, [at(9)]);
  }
  assert.equal(cries, 0);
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
