import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA, type Boss, type Prey, beginAttack, createBoss, hurtBoss, moveBoss, tickAttack, tickShots } from '../src/boss.ts';
import { BEHEMOTH, VOUIVRE } from '../src/content/bosses.ts';
import { packShot, unpackShot } from '../src/protocol.ts';
import { DROP, shotAt } from '../src/shots.ts';
import { gauge, stunned } from '../src/stagger.ts';

const T = 1000 / 60;
const RADIUS = 0.3; // chasseur
const BACK = { part: 'corps', back: true };
const HEAD = { part: 'tête', back: false };

/** Joue une attaque ; `move` déplace les joueurs à chaque pas. Renvoie combien de projectiles ont touché chacun. */
function play(id: string, prey: Prey[], move: (t: number, b: Boss) => void = () => {}): { b: Boss; hits: Map<number, Set<number>>; launched: number } {
  const b = createBoss(VOUIVRE, 7, prey.length);
  Object.assign(b, { x: 0, y: 0, target: prey[0].id });
  beginAttack(b, id);
  const hits = new Map(prey.map((p) => [p.id, new Set<number>()]));
  for (let t = 0; t < 9000; t += T) {
    move(t, b);
    tickShots(b, T);
    moveBoss(b, prey, T, false);
    tickAttack(b, T, prey);
    for (const s of b.shots) for (const p of prey) {
      const at = shotAt(s);
      if (at.live && Math.hypot(at.x - p.x, at.y - p.y) < at.r + RADIUS) hits.get(p.id)!.add(s.id);
    }
  }
  assert.equal(b.shots.length, 0, 'rien ne reste en l’air');
  return { b, hits, launched: b.shotId };
}

test('boules de feu : elles touchent qui reste immobile, pas qui marche de côté ni qui est sous la gueule', () => {
  const still = play('embers', [{ id: 1, x: 0, y: 25, alive: true }]);
  assert.equal(still.launched, 7); // 1 + 1 + éventail de 5
  assert.equal(still.hits.get(1)!.size, 3);
  const p = { id: 1, x: 0, y: 18, alive: true };
  assert.equal(play('embers', [p], () => { p.x += 4.2 / 60; }).hits.get(1)!.size <= 1, true, 'l’éventail peut encore toucher, il faut rouler');
  assert.equal(play('embers', [{ id: 1, x: 0, y: 5, alive: true }]).hits.get(1)!.size, 0);
});

test('boules de feu : à plusieurs, chacun la sienne ; à terre, on n’est plus visé', () => {
  const team = [{ id: 1, x: 0, y: 30, alive: true }, { id: 2, x: 14, y: 28, alive: true }, { id: 3, x: -14, y: 28, alive: false }];
  const { hits } = play('embers', team);
  assert.ok(hits.get(1)!.size >= 1 && hits.get(2)!.size >= 1);
  assert.equal(hits.get(3)!.size, 0);
});

test('pluie de braises : une par joueur et par salve ; à 4,2 m/s, arme lourde sortie, on sort de l’ombre après 250 ms de réaction', () => {
  const still = play('rain', [{ id: 1, x: 0, y: 15, alive: true }, { id: 2, x: 9, y: 9, alive: true }]);
  assert.equal(still.launched, 5 * (2 + 2));
  assert.ok(still.hits.get(1)!.size >= 5 && still.hits.get(2)!.size >= 5);
  const p = { id: 1, x: 0, y: 15, alive: true };
  const aimed = new Set<number>();
  const { hits } = play('rain', [p], (t, b) => {
    if (t > 1250) p.x += 4.2 / 60;
    for (const s of b.shots) if (s.age < T && Math.hypot(s.tx - p.x, s.ty - p.y) < 0.2) aimed.add(s.id);
  });
  assert.equal(aimed.size, 5);
  assert.deepEqual([...hits.get(1)!].filter((id) => aimed.has(id)), []);
  assert.ok((DROP.fallMs - 250) * 0.0042 > DROP.r + RADIUS);
});

test('pluie de braises : contre le mur, elle tombe dans l’arène', () => {
  const b = createBoss(VOUIVRE, 1);
  const prey = [{ id: 1, x: ARENA - 1, y: 0, alive: true }];
  beginAttack(b, 'rain');
  for (let t = 0; t < 4000; t += T) { tickAttack(b, T, prey); for (const s of b.shots) assert.ok(Math.hypot(s.tx, s.ty) <= ARENA); }
});

test('étourdi : l’attaque est coupée, il ne frappe ni ne bouge, puis il reprend', () => {
  for (const sheet of [VOUIVRE, BEHEMOTH]) {
    const b = createBoss(sheet, 3);
    const prey = [{ id: 1, x: 0, y: 12, alive: true }];
    beginAttack(b, sheet.attacks[0].id);
    assert.equal(hurtBoss(b, b.rules.threshold, 1, BACK), false, 'jauge pleine : il manque la tête');
    assert.equal(gauge(b.stagger, b.rules), 1);
    assert.ok(b.attack);
    assert.equal(hurtBoss(b, 10, 1, HEAD), true);
    assert.equal(b.attack, null);
    const [x, y, facing, serial] = [b.x, b.y, b.facing, b.serial];
    let ms = 0;
    for (; stunned(b.stagger); ms += T) { moveBoss(b, prey, T); tickAttack(b, T, prey); assert.deepEqual([b.x, b.y, b.facing, b.serial], [x, y, facing, serial]); }
    assert.ok(Math.abs(ms - b.rules.stunMs) < 2 * T);
    for (let t = 0; t < 8000 && b.serial === serial; t += T) { moveBoss(b, prey, T); tickAttack(b, T, prey); }
    assert.ok(b.serial > serial, 'il se remet à attaquer');
  }
});

test('étourdi : jamais en plein vol, et la jauge attend le prochain coup à la tête', () => {
  const b = createBoss(VOUIVRE, 3);
  beginAttack(b, 'dive');
  b.time = 2000;
  assert.equal(hurtBoss(b, 0.27 * b.full, 1, HEAD), false);
  b.time = 4000; // cornes plantées
  assert.equal(hurtBoss(b, 10, 1, HEAD), true);
});

test('projectile sur le réseau : vu en retard, il est au même endroit', () => {
  const b = createBoss(VOUIVRE, 5);
  beginAttack(b, 'embers');
  const prey = [{ id: 1, x: 6, y: 30, alive: true }];
  while (!b.shots.length) tickAttack(b, T, prey);
  const sent = JSON.parse(JSON.stringify(b.shots.map(packShot)));
  for (let t = 0; t < 200 - 1e-6; t += T) tickShots(b, T);
  const [here, there] = [shotAt(b.shots[0]), shotAt(unpackShot(sent[0], 200))];
  assert.ok(Math.hypot(here.x - there.x, here.y - there.y) < 0.05);
});
