import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SLAYER } from '../src/content/weapon.ts';
import { GREATSWORD } from '../src/content/greatsword.ts';
import { STEED } from '../src/content/steed.ts';
import { LANCE } from '../src/content/lance.ts';
import { ticks } from '../src/math.ts';
import { pack, packWalk, unpack, validPose, validWalk } from '../src/protocol.ts';
import { type Slayer, type SlayerInput, createSlayer, hurtSlayer, noInput, riding, slayerInvincible, stepSlayer } from '../src/slayer.ts';
import { unpackSteed } from '../src/steed.ts';

const hunter = (weapon = GREATSWORD) => createSlayer(weapon, 0, 0);
/** Un appui (ou rien) au premier tick, puis la même direction pendant `ms`. */
function play(s: Slayer, ms: number, press: Partial<SlayerInput> = {}, held: Partial<SlayerInput> = {}): void {
  for (let i = 0; i < ticks(ms); i++) stepSlayer(s, { ...noInput(), ...held, ...(i ? {} : press) });
}
function mounted(weapon = GREATSWORD): Slayer {
  const s = hunter(weapon);
  play(s, STEED.comeMs + STEED.mountMs + 50, { call: true });
  assert.ok(riding(s));
  return s;
}

test('monture : elle surgit derrière lui, n’est là qu’après 1,5 s, puis il monte', () => {
  const s = hunter();
  play(s, 17, { call: true });
  assert.ok(s.steed!.x < -14, 'il regarde vers +x : elle vient de l’autre côté');
  play(s, STEED.comeMs - 100);
  assert.equal(s.steed!.stage, 'come');
  assert.equal(s.action, 'idle', 'il reste libre de ses gestes en l’attendant');
  play(s, 150);
  assert.equal(s.action, 'mount');
  assert.ok(!slayerInvincible(s), 'monter ne protège pas');
  play(s, STEED.mountMs);
  assert.ok(riding(s) && !s.drawn);
  assert.ok(Math.hypot(s.x, s.y) < 1.5);
});

test('monture : elle le rejoint même s’il court ou s’il roule', () => {
  const s = hunter();
  play(s, 1000, { call: true }, { mx: 1, sprint: true });
  play(s, 1400, { roll: true }, { mx: 1, sprint: true });
  assert.ok(riding(s));
});

test('monture : plus rapide qu’à pied, encore plus au galop, et elle s’arrête en quelques mètres', () => {
  const speed = (sprint: boolean) => { const s = mounted(); play(s, 1000, {}, { mx: 1, sprint }); const x = s.x; play(s, 1000, {}, { mx: 1, sprint }); return s.x - x; };
  assert.ok(Math.abs(speed(false) - STEED.trot) < 0.1 && Math.abs(speed(true) - STEED.gallop) < 0.1);
  assert.ok(STEED.trot > SLAYER.sprint);
  const s = mounted();
  play(s, 1500, {}, { mx: 1, sprint: true });
  const x = s.x;
  play(s, 1000);
  assert.ok(s.steed!.speed === 0 && s.x - x < 5);
});

test('monture : la potion est prioritaire, elle attend ; en rappuyant, il monte', () => {
  const s = hunter();
  s.hp = 40;
  play(s, 500, { call: true });
  play(s, 2100, { drink: 'petite' });
  assert.equal(s.hp, 60);
  assert.equal(s.action, 'idle', 'il n’est pas monté tout seul');
  assert.equal(s.steed!.stage, 'wait');
  play(s, STEED.mountMs + 50, { call: true });
  assert.ok(riding(s));
});

test('monture : il boit en selle, sans ralentir', () => {
  const s = mounted();
  s.hp = 40;
  play(s, 1000, {}, { mx: 1, sprint: true });
  const x = s.x;
  play(s, 1950, { drink: 'grande' }, { mx: 1, sprint: true });
  assert.ok(riding(s) && s.x - x > 0.95 * STEED.gallop * 1.95);
  play(s, 100);
  assert.deepEqual([s.hp, s.flasks.grande, riding(s)], [75, 9, true]);
});

test('monture : vulnérable en selle, un coup le jette à bas ; à terre, elle s’en va', () => {
  const s = mounted();
  assert.ok(!slayerInvincible(s));
  const { outcome, lost } = hurtSlayer(s, 20, 0);
  assert.ok(outcome === 'hurt' && lost > 0 && !riding(s) && s.steed!.stage === 'leave');
  play(s, STEED.leaveMs + 50);
  assert.equal(s.steed, null);
  const dead = mounted();
  hurtSlayer(dead, 999, 0);
  play(dead, STEED.leaveMs + 50, {}, { mx: 1 });
  assert.deepEqual([dead.action, dead.steed], ['dead', null]);
});

test('monture : un coup reçu en l’attendant n’annule pas le sauvetage', () => {
  const s = hunter();
  play(s, 1400, { call: true });
  hurtSlayer(s, 20, 0, 4);
  play(s, 2600);
  assert.ok(riding(s));
});

test('monture : frapper, rouler, lever l’écu ou rappuyer fait descendre aussitôt', () => {
  for (const [press, action] of [[{ left: true }, 'attack'], [{ roll: true }, 'roll'], [{ call: true }, 'idle'], [{ carve: true }, 'carve']] as const) {
    const s = mounted();
    play(s, 34, press);
    assert.deepEqual([s.action, s.steed!.stage], [action, 'leave']);
  }
  const s = mounted(LANCE);
  play(s, 34, {}, { rightHeld: true });
  assert.deepEqual([s.action, s.steed!.stage], ['guard', 'leave']);
});

test('monture : s’il choisit de se battre en l’attendant, elle patiente puis repart', () => {
  const s = hunter();
  play(s, 1000, { call: true });
  play(s, 3000, { left: true });
  assert.deepEqual([s.action, s.steed!.stage], ['idle', 'wait']);
  play(s, STEED.waitMs + STEED.leaveMs);
  assert.equal(s.steed, null);
});

test('monture : les autres la voient', () => {
  const s = mounted();
  play(s, 500, {}, { mx: 1 });
  const p = JSON.parse(JSON.stringify(pack(s, 1, 0, false, 0)));
  assert.ok(validPose(p));
  const seen = hunter();
  unpack(seen, p);
  assert.ok(riding(seen) && Math.abs(seen.steed!.speed - STEED.trot) < 0.01);
  assert.ok(!validPose(p.with(22, 9)) && !validPose(p.with(23, NaN)));
  const walk = packWalk({ x: 1, z: 2, y: 3 }, 0, 1, 0, true, false, 0, s.steed);
  assert.ok(validWalk(walk) && !validWalk(walk.slice(0, 9)));
  assert.equal(unpackSteed([0, 0, 0, 0, 0]), null);
});
