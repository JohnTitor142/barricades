import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA, activePass, beginAttack, createBoss, hurtBoss, moveBoss, safeDistance, tickAttack } from '../src/boss.ts';
import { BOSSES, VOUIVRE } from '../src/content/bosses.ts';
import { GREATSWORD } from '../src/content/greatsword.ts';
import { LANCE } from '../src/content/lance.ts';
import { TWINBLADES } from '../src/content/twinblades.ts';
import { SLAYER } from '../src/content/weapon.ts';
import { bodyPush, roomCode, shoveOf, shoveTaken } from '../src/coop.ts';
import { pack, unpack, validPose } from '../src/protocol.ts';
import { type Slayer, blade, createSlayer, noInput, stepSlayer, sweep } from '../src/slayer.ts';

const T = 1000 / 60;

test('monstre : il s’approche, attaque, se repose, et reste dans l’arène', () => {
  for (const sheet of Object.values(BOSSES)) {
    const b = createBoss(sheet, 5);
    const seen = new Set<string>();
    const p = { id: 1, x: 0, y: 15, alive: true };
    for (let t = 0; t < 300_000; t += T) { // un joueur qui court à 6,5 m/s et se tient plus ou moins loin, parfois contre le mur
      if (t < 180_000 && t + T >= 180_000) hurtBoss(b, 0.6 * b.hp, 1); // il enrage, s'il en est capable
      const goal = [3, 8, 12, 60][Math.floor(t / 12_000) % 4];
      const d = Math.hypot(p.x - b.x, p.y - b.y) || 1;
      const k = Math.max(-6.5, Math.min(6.5, (goal - d) * 5)) / 60 / d;
      p.x += (p.x - b.x) * k;
      p.y += (p.y - b.y) * k;
      if (t % 48_000 > 12_000 && t % 48_000 < 36_000) { p.x += ((p.y - b.y) / d) * (6.5 / 60); p.y -= ((p.x - b.x) / d) * (6.5 / 60); } // de près, il lui tourne autour
      const wall = Math.min(1, (ARENA - 1) / Math.hypot(p.x, p.y));
      p.x *= wall;
      p.y *= wall;
      const prey = [p];
      moveBoss(b, prey, T);
      if (b.attack) seen.add(b.attack.id);
      tickAttack(b, T, prey);
      assert.ok(Number.isFinite(b.x + b.y + b.facing) && Math.hypot(b.x, b.y) < ARENA + 5);
    }
    const burst = sheet.attacks.flatMap((a) => [a.smash, a.swell?.into]); // il faut l'attirer dans un bloc, ou le crever : tests à part
    assert.deepEqual([...seen].sort(), sheet.attacks.map((a) => a.id).filter((id) => !burst.includes(id)).sort(), `${sheet.id} doit se servir de toutes ses attaques`);
  }
});

test('monstre : chaque passage d’une attaque touche à l’instant de la fiche', () => {
  const b = createBoss(VOUIVRE, 1);
  beginAttack(b, 'bite');
  const passes = new Set<number>();
  for (let t = 0; t < b.sheet.attacks.find((a) => a.id === 'bite')!.total + T; t += T) { if (b.attack) passes.add(activePass(b)); tickAttack(b, T); }
  assert.deepEqual([...passes].sort(), [-1, 0, 1, 2]);
  assert.equal(b.attack, null);
});

test('monstre : à plusieurs, il change de cible, préfère qui le frappe, et ignore qui est à terre', () => {
  const count = (threat: number) => {
    const b = createBoss(VOUIVRE, 3, 2);
    const prey = [{ id: 1, x: 8, y: 0, alive: true }, { id: 2, x: -8, y: -8, alive: true }];
    const n: Record<number, number> = { 1: 0, 2: 0 };
    for (let k = 0; k < 400; k++) {
      Object.assign(b, { x: 0, y: -4 });
      hurtBoss(b, 0, 2);
      b.threat[2] = threat;
      beginAttack(b, 'gust');
      for (let t = 0; b.attack; t += T) tickAttack(b, T, prey);
      n[b.target]++;
    }
    return n;
  };
  const calm = count(0);
  assert.ok(calm[1] > 100 && calm[2] > 100, `chacun son tour : ${JSON.stringify(calm)}`);
  assert.ok(count(600)[2] > calm[2] + 40);
  // Un joueur au contact et qui frappe, un autre à 25 m : lui aussi doit être visé de temps en temps.
  const far = createBoss(VOUIVRE, 3, 2);
  let away = 0;
  for (let k = 0; k < 400; k++) {
    Object.assign(far, { x: 0, y: 0, shots: [] });
    far.threat[1] = 500;
    beginAttack(far, 'gust');
    while (far.attack) tickAttack(far, T, [{ id: 1, x: 0, y: 4, alive: true }, { id: 2, x: 0, y: 25, alive: true }]);
    if (far.target === 2) away++;
  }
  assert.ok(away > 60 && away < 180, `visé de loin ${away} fois sur 400`);
  const b = createBoss(VOUIVRE, 3, 2);
  b.target = 1;
  moveBoss(b, [{ id: 1, x: 8, y: 0, alive: false }, { id: 2, x: -8, y: 0, alive: true }], T);
  assert.equal(b.target, 2);
});

/** Deux pages qui se voient avec `lag` ms de retard. A avance vers B, immobile, pendant 1,3 s, puis s'arrête. */
function shoving(lag: number, speed: number): { moved: number; gap: number; least: number } {
  const make = (x: number, weapon: typeof LANCE) => ({ x, y: 0, action: 'idle' as Slayer['action'], weapon, moving: false, view: { x, y: 0 }, past: [] as { x: number; moving: boolean }[] });
  const a = make(0, GREATSWORD);
  const b = make(3, TWINBLADES);
  let least = 9;
  const late = Math.round((lag + 20) / T); // le trajet, plus l'attente du prochain envoi
  for (let i = 0; i < 130; i++) {
    a.moving = i < 78;
    if (a.moving) a.x += speed / 60;
    for (const p of [a, b]) p.past.push({ x: p.x, moving: p.moving });
    for (const [me, other] of [[a, b], [b, a]]) {
      const seen = other.past[Math.max(0, i - late)];
      me.view.x += (seen.x - me.view.x) * (1 - Math.exp(-T / 55));
      me.x += bodyPush(me, { ...other, x: me.view.x, moving: seen.moving }, me === a ? 1 : -1).x;
    }
    least = Math.min(least, b.x - a.x);
  }
  return { moved: b.x - 3, gap: b.x - a.x, least };
}
test('bousculade : en marchant contre un allié on le pousse, sans jamais le traverser, même avec 200 ms de latence', () => {
  for (const lag of [0, 50, 100, 200]) {
    const walk = shoving(lag, 6.5);
    assert.ok(walk.moved > 1.2 && walk.gap > 0.8 && walk.least > 0.2, `${lag} ms : ${JSON.stringify(walk)}`);
  }
});

test('bousculade : le plus lourd bouge le moins, qui avance pousse qui est immobile', () => {
  const a = createSlayer(GREATSWORD, 0, 0);
  const b = createSlayer(TWINBLADES, 0.7, 0);
  assert.ok(Math.abs(bodyPush(a, b, 1).x) < Math.abs(bodyPush(b, a, -1).x));
  const walker = { ...a, moving: true };
  assert.ok(Math.abs(bodyPush(b, walker, -1).x) > 3 * Math.abs(bodyPush(walker, b, 1).x));
  assert.deepEqual(bodyPush(a, createSlayer(LANCE, 2, 0), 1), { x: 0, y: 0 });
  const same = createSlayer(GREATSWORD, 0, 0); // l'un sur l'autre : ils partent chacun de leur côté
  assert.ok(bodyPush(a, same, 1).x > 0 && bodyPush(same, a, -1).x < 0);
});

test('bousculade : l’arme pousse un allié sans jamais le blesser, moins derrière un écu', () => {
  assert.ok(shoveOf(14, false) < 0.5 && shoveOf(200, false) === 4 && shoveOf(20, true) === 3);
  const s = createSlayer(LANCE, 0, 0);
  assert.equal(shoveTaken(s, 3), 3);
  for (let i = 0; i < 20; i++) stepSlayer(s, { ...noInput(0), rightHeld: true });
  assert.ok(shoveTaken(s, 3) < 1.1);
  assert.equal(s.hp, 100);
});

test('la lame qui a touché le monstre peut encore bousculer un allié', () => {
  const s = createSlayer(TWINBLADES, 0, 0);
  s.drawn = true;
  stepSlayer(s, { ...noInput(0), left: true });
  while (!blade(s)) stepSlayer(s, noInput(0));
  s.struck.push(blade(s)!.hit);
  assert.equal(blade(s), null);
  assert.ok(sweep(s));
});

test('réseau : une pose fait l’aller-retour, une pose abîmée est refusée', () => {
  const s = createSlayer(LANCE, 1.234, -5);
  s.drawn = true;
  stepSlayer(s, { ...noInput(1), left: true });
  const p = JSON.parse(JSON.stringify(pack(s, 0.5, 0, true, 3)));
  assert.ok(validPose(p));
  const copy = createSlayer(LANCE, 0, 0);
  assert.deepEqual(unpack(copy, p), { mx: 0.5, my: 0, sprint: true });
  assert.deepEqual([copy.action, copy.move, copy.t, copy.drawn, copy.x], [s.action, s.move, s.t, true, 1.23]);
  const other = createSlayer(GREATSWORD, 0, 0); // coup inconnu de cette arme
  unpack(other, p);
  assert.deepEqual([other.action, other.move], ['idle', null]);
  for (const bad of [null, {}, p.slice(1), (p as unknown[]).with(0, null), p.with(0, 1e9), p.with(6, 99), p.with(8, 5)]) assert.equal(validPose(bad), false);
});

test('codes de salon : quatre lettres sans I, L ni O', () => {
  const state = { seed: 9 };
  const codes = Array.from({ length: 300 }, () => roomCode(state));
  assert.ok(codes.every((c) => /^[A-HJKMNP-Z]{4}$/.test(c)) && new Set(codes).size > 290);
});

test('un colosse : il frappe bien moins des poings qui tourne autour de lui ; à qui est derrière, la queue', () => {
  assert.ok(BOSSES.behemoth.size > 2 * BOSSES.vouivre.size, 'la Vouivre est l’un des plus petits');
  const slams = (around: boolean) => {
    const b = createBoss(BOSSES.behemoth, 4);
    const p = { id: 1, x: 0, y: safeDistance(b), alive: true };
    const count: Record<string, number> = { slam: 0, tail: 0, stomp: 0, charge: 0 };
    for (let t = 0, a = Math.PI; t < 60_000; t += T) {
      a += (SLAYER.sprint / 9) * (T / 1000); // en sprintant à 9 m de lui, au ras de ses pattes
      if (!around) Object.assign(p, { x: b.x + 15 * Math.sin(b.facing), y: b.y + 15 * Math.cos(b.facing) });
      else Object.assign(p, { x: b.x + 9 * Math.sin(a), y: b.y + 9 * Math.cos(a) });
      moveBoss(b, [p], T);
      const id = b.attack?.id;
      if (tickAttack(b, T, [p])) count[id!]++;
    }
    return count;
  };
  const [front, circling] = [slams(false), slams(true)];
  assert.ok(front.slam >= 10 && front.tail === 0, JSON.stringify(front));
  assert.ok(circling.slam < front.slam / 2 && circling.tail + circling.stomp >= 5 && circling.tail > 0, JSON.stringify(circling));
});

test('un colosse : qui vient d’arriver ou de revenir n’est à portée d’aucune attaque', () => {
  const b = createBoss(BOSSES.behemoth, 1);
  for (const x of b.sheet.attacks) for (let a = 0; a <= Math.PI; a += 0.1) assert.ok(!x.range(safeDistance(b), a, () => 0), x.id);
});
