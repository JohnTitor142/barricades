// La Vouivre bouge comme une bête : à-coups, marche dans l'axe, repos après chaque coup.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Boss, beginAttack, clipTime, createBoss, moveBoss, tickAttack, twist } from '../src/boss.ts';
import { VOUIVRE } from '../src/content/bosses.ts';
import { angleDiff } from '../src/math.ts';

const T = 1000 / 60;
const BLOWS = VOUIVRE.attacks.filter((a) => a.damage); // sans le cri de rage
const GAIT = VOUIVRE.gait!;
const at = (d: number, angle: number) => ({ id: 0, x: d * Math.sin(angle), y: d * Math.cos(angle), alive: true });
/** Au centre de l'arène, face à +y, sans envie d'attaquer. */
const calm = (seed: number): Boss => Object.assign(createBoss(VOUIVRE, seed), { x: 0, y: 0, cooldown: 1e9 });

test('se retourner : la tête d’abord, puis des à-coups de 30 à 45° séparés d’arrêts inégaux, environ 2 s en tout', () => {
  const times: number[] = [];
  for (let seed = 1; seed <= 60; seed++) {
    const b = calm(seed * 7);
    const me = at(9, Math.PI - 0.01);
    const stops: number[] = [];
    let [t, still, jerks] = [0, 0, 0];
    while (b.pivot || Math.abs(angleDiff(Math.PI - 0.01, b.facing)) >= GAIT.slack) {
      const before = b.facing;
      const fresh = !b.pivot;
      moveBoss(b, [me], T);
      t += T;
      if (b.pivot && fresh) { jerks++; stops.push(still); still = 0; assert.ok(Math.abs(b.pivot.by) <= GAIT.jerk[1] + 1e-9); }
      if (!b.pivot) still += T;
      assert.ok(Math.abs(angleDiff(b.facing, before)) < 0.09, 'aucun saut');
      assert.deepEqual([b.x, b.y], [0, 0]);
    }
    assert.ok(stops[0] >= GAIT.lookMs - T, 'elle regarde avant de bouger');
    assert.ok(jerks >= 3 && jerks <= 6, `${jerks} à-coups`);
    if (stops.length > 2) assert.ok(new Set(stops.slice(1).map(Math.round)).size > 1 || stops.length < 4);
    times.push(t);
  }
  times.sort((p, q) => p - q);
  assert.ok(times[30] > 1500 && times[30] < 2500, `médiane ${Math.round(times[30])} ms`);
});

test('petit écart : seule la tête bouge', () => {
  const b = calm(3);
  for (let t = 0; t < 3000; t += T) moveBoss(b, [at(9, 0.35)], T);
  assert.equal(b.facing, 0);
});

test('elle marche droit devant elle, jamais de côté, et finit par rejoindre sa cible en courbe', () => {
  const b = calm(5);
  const me = at(45, 0.9);
  let walked = 0;
  for (let t = 0; t < 20_000; t += T) {
    const [x, y] = [b.x, b.y];
    moveBoss(b, [me], T);
    const step = Math.hypot(b.x - x, b.y - y);
    if (!step) continue;
    walked += step;
    assert.ok(Math.abs(angleDiff(Math.atan2(b.x - x, b.y - y), b.facing)) < 1e-6);
  }
  assert.ok(walked > 30 && Math.hypot(me.x - b.x, me.y - b.y) <= VOUIVRE.stopAt + 0.2);
});

test('au sol, elle ne corrige pas sa visée de plus de 40° avant un coup, même si on lui tourne autour', () => {
  for (const attack of BLOWS) {
    if (attack.flight) continue;
    const b = calm(1);
    beginAttack(b, attack.id);
    let angle = 0;
    const last = attack.active[0]?.[0] ?? 900;
    while (b.attack && b.time < last) {
      angle += 2.5 * (T / 1000);
      moveBoss(b, [at(9, angle)], T);
      tickAttack(b, T, [at(9, angle)]);
    }
    assert.ok(Math.abs(b.facing - (attack.spin ? twist(b) : 0)) <= GAIT.aim + 0.02, attack.id);
  }
});

test('après son dernier coup elle reste exposée, sans suivre sa cible', () => {
  for (const attack of BLOWS) {
    const b = calm(1);
    beginAttack(b, attack.id);
    Object.assign(b, { attack, keep: 1 }); // seul, sans rien enchaîner
    const danger = attack.active.at(-1)?.[1] ?? attack.shoots!.volleys.at(-1)!.at;
    assert.ok(attack.rest && attack.rest.at - attack.rest.sway >= danger, `${attack.id} : elle ne souffle qu'une fois le coup passé`);
    while (b.time < attack.rest.at) { moveBoss(b, [at(9, 0)], T); tickAttack(b, T, [at(9, 0)]); }
    const place = [b.x, b.y, b.facing];
    while (b.time < attack.rest.at + attack.rest.ms) { moveBoss(b, [at(9, 2)], T); tickAttack(b, T, [at(9, 2)]); }
    assert.deepEqual([b.x, b.y, b.facing], place, attack.id);
    const quick = ['snap', 'pounce', 'gust', 'embers'].includes(attack.id); // les petits coups, qui s'enchaînent
    assert.ok(attack.total - danger > (quick ? 1100 : 1900), `${attack.id} : ${attack.total - danger} ms d'ouverture`);
  }
});

test('l’animation s’attarde sans jamais sauter', () => {
  for (const attack of BLOWS) {
    for (let t = T; t < attack.total; t += T) {
      const step = clipTime(attack, t) - clipTime(attack, t - T);
      assert.ok(Math.abs(step) < 3 * T, `${attack.id} à ${Math.round(t)} ms : ${step.toFixed(0)}`);
    }
    assert.equal(clipTime(attack, attack.total), attack.total - attack.rest!.ms);
  }
});

test('cleave : il finit vraiment de dos', () => {
  const b = calm(1);
  beginAttack(b, 'cleave');
  while (b.attack) tickAttack(b, T, [at(9, 0)]);
  assert.ok(Math.abs(angleDiff(b.facing, Math.PI)) < 0.02);
});

test('cible dans son dos : tantôt il se retourne, tantôt il frappe derrière lui', () => {
  const n = { turned: 0, struck: 0 };
  for (let seed = 1; seed <= 300; seed++) {
    const b = Object.assign(createBoss(VOUIVRE, seed * 13), { x: 0, y: 0, cooldown: 0 });
    const me = at(9, Math.PI - 0.01);
    while (!b.attack) moveBoss(b, [me], T);
    n[Math.abs(angleDiff(Math.PI, b.facing)) > 1.2 ? 'struck' : 'turned']++;
  }
  assert.ok(n.struck > 60 && n.turned > 60, JSON.stringify(n));
});
