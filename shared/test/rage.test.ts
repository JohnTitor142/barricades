// La Vouivre enrage par moments (trois seuils de points de vie), puis s'épuise : pauses plus courtes et enchaînements, mais des signaux inchangés.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA, type Boss, beginAttack, clipTime, createBoss, enrage, hurtBoss, moveBoss, paced, pauseOf, tickAttack } from '../src/boss.ts';
import { BEHEMOTH, VOUIVRE } from '../src/content/bosses.ts';
import { FELLED, SLAYER } from '../src/content/weapon.ts';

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
    assert.deepEqual([quick.active, quick.damage, quick.shoots], [attack.active, attack.damage, attack.shoots]);
    if (!keep && attack.flow) { // il enchaîne : son geste est coupé, une fois le coup passé
      assert.equal(quick.total, attack.flow);
      assert.ok(attack.flow > (attack.active.at(-1)?.[1] ?? 0) && attack.flow <= (attack.rest?.at ?? attack.total), attack.id);
      for (let t = 0; t <= attack.flow; t += 50) assert.equal(clipTime(quick, t), clipTime(attack, t));
      continue;
    }
    if (!attack.rest) { assert.equal(quick, attack); continue; }
    assert.equal(quick.total, attack.total - attack.rest.ms * (1 - keep));
    for (let t = 0; t <= attack.rest.at; t += 50) assert.equal(clipTime(quick, t), clipTime(attack, t));
    for (let t = T; t < quick.total; t += T) assert.ok(Math.abs(clipTime(quick, t) - clipTime(quick, t - T)) < 3 * T, attack.id);
    assert.equal(Math.round(clipTime(quick, quick.total)), attack.total - attack.rest.ms);
  }
  assert.ok(pauseOf(angry(1)) < pauseOf(ready(1)));
});

/** Tout ce qu'il enchaîne à partir de ce coup, sans pause. */
function chain(b: Boss, first: string, me: ReturnType<typeof at>): string[] {
  beginAttack(b, first);
  const seen = [first];
  let { serial } = b;
  while (b.attack) {
    tickAttack(b, T, [me]);
    if (b.attack && b.serial !== serial) { serial = b.serial; seen.push(b.attack.id); assert.equal(b.time, 0); }
    if (b.attack && b.time > 0) moveBoss(b, [me], T, false);
  }
  return seen;
}

test('suites de coups : trois au plus au calme, quatre en rage, et le dernier laisse son ouverture', () => {
  const { max, after } = VOUIVRE.combos!;
  for (const [mad, most] of max.entries()) {
    const lengths = new Set<number>();
    const pairs = new Set<string>();
    for (const first of Object.keys(after)) for (let seed = 1; seed <= 150; seed++) {
      const b = mad ? angry(seed * 7919) : ready(seed * 7919);
      if (first === 'flip') b.bouts = 1;
      const seen = chain(b, first, at([8, 11, 15][seed % 3]));
      lengths.add(seen.length);
      seen.slice(1).forEach((id, i) => { pairs.add(`${seen[i]}>${id}`); assert.ok(after[seen[i]].some((x) => x.to === id && (mad ? x.angry ?? x.chance : x.chance) > 0), `${seen[i]} puis ${id}`); });
      assert.ok(b.keep > 0 && b.cooldown > 0, 'elle souffle après sa suite');
    }
    assert.equal(Math.max(...lengths), most);
    assert.ok(lengths.has(1), 'parfois un seul coup : on ne sait jamais');
    assert.ok(pairs.has('cleave>lash') && pairs.has('snap>cleave') && pairs.has('hop>pounce') && pairs.has('flip>flip') === Boolean(mad), [...pairs].join(' '));
  }
});

test('retour de queue : elle finit de face, là d’où elle était partie', () => {
  const b = ready(1);
  beginAttack(b, 'cleave');
  while (b.attack) tickAttack(b, T, []);
  beginAttack(b, 'lash', true);
  while (b.attack) tickAttack(b, T, []);
  assert.ok(Math.abs(Math.sin(b.facing)) < 0.02 && Math.cos(b.facing) > 0.99);
});

test('suite abandonnée : trop loin ou sans cible, elle finit son geste et laisse toute son ouverture', () => {
  const lasts = (prey: ReturnType<typeof at>[], wear = 0): [string | undefined, number] => {
    const b = ready(1);
    beginAttack(b, 'cleave');
    Object.assign(b, { attack: paced(named('cleave'), 0), keep: 0 });
    b.wear.queue = wear;
    const { serial } = b;
    let ms = 0;
    while (b.serial === serial && b.attack) { tickAttack(b, T, prey); ms += T; }
    return [b.attack?.id, ms];
  };
  const { flow, total } = named('cleave');
  const [next, soon] = lasts([at(8)]);
  assert.equal(next, 'lash');
  assert.ok(soon < flow! + 2 * T);
  for (const [prey, wear] of [[[at(30)], 0], [[{ ...at(8), alive: false }], 0], [[at(12, 1)], 1]] as [ReturnType<typeof at>[], number][]) {
    const [none, ms] = lasts(prey, wear);
    assert.equal(none, undefined);
    assert.ok(Math.abs(ms - total) < 2 * T, `${ms} ms`);
  }
});

test('actes : la Volte ne vient qu’après la première rage', () => {
  const used = (b: Boss): Set<string> => { const seen = new Set<string>(); for (let t = 0; t < 90_000; t += T) { moveBoss(b, [at(9)], T); if (b.attack) seen.add(b.attack.id); tickAttack(b, T, [at(9)]); } return seen; };
  assert.ok(!used(ready(2)).has('flip'));
  assert.ok(used(Object.assign(ready(2), { bouts: 1 })).has('flip'));
});

test('recul : elle saute en arrière, sans blesser, et reste dans l’arène', () => {
  const b = ready(1);
  beginAttack(b, 'hop');
  while (b.attack && b.time < 700) { moveBoss(b, [at(5)], T, false); tickAttack(b, T, []); }
  assert.ok(Math.abs(b.y + 11) < 0.3 && Math.abs(b.x) < 0.3, `${b.x} ${b.y}`);
  const cornered = Object.assign(ready(1), { y: -(ARENA - 8) });
  beginAttack(cornered, 'hop');
  while (cornered.attack) { moveBoss(cornered, [at(5)], T, false); tickAttack(cornered, T, []); assert.ok(Math.hypot(cornered.x, cornered.y) < ARENA); }
});

test('renversé par un coup d’une suite, on se relève hors d’atteinte le temps de réagir', () => {
  assert.ok(FELLED.graceMs >= 250 && SLAYER.graceMs >= 250);
});
