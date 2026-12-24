import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HUNTER, MOVES, ROLL } from '../src/content/hunter.ts';
import { idleInput, inRollIframes, type Input } from '../src/hunter.ts';
import { msOf, ticks } from '../src/math.ts';
import { type World, createWorld, step } from '../src/world.ts';

const make = (): World => { const w = createWorld(1); w.passive = true; return w; };
const run = (w: World, ms: number, input: Partial<Input> = {}) => {
  const out = [];
  for (let i = 0; i < ticks(ms); i++) out.push(...step(w, { ...idleInput(), ...input }));
  return out;
};
const press = (w: World, input: Partial<Input>) => step(w, { ...idleInput(), ...input });
/** Joueur collé au boss, tourné vers lui. */
const melee = (): World => { const w = make(); w.hunter.x = w.boss.x - 80; return w; };

test('roulade : distance, endurance, fenêtre d’invincibilité', () => {
  const w = make();
  const x = w.hunter.x;
  press(w, { roll: true, mx: 1 });
  assert.equal(w.hunter.stamina, HUNTER.stamina - ROLL.stamina);
  const invincible: number[] = [];
  while (w.hunter.action === 'roll') {
    if (inRollIframes(w.hunter)) invincible.push(msOf(w.hunter.t));
    step(w, idleInput());
  }
  assert.ok(Math.abs(w.hunter.x - x - ROLL.distance) < 1);
  assert.ok(Math.abs(invincible.length * (1000 / 60) - (ROLL.iframeTo - ROLL.iframeFrom)) < 20);
});

test('une attaque engage : la roulade n’annule pas la préparation', () => {
  const w = make();
  press(w, { heavy: true });
  run(w, 100);
  press(w, { roll: true });
  assert.equal(w.hunter.action, 'attack');
});

test('mémoire d’entrée : un appui un peu tôt part à la fin, un appui trop tôt est perdu', () => {
  const m = MOVES.light1;
  const open = m.windup + m.active + m.chain;
  const early = make();
  press(early, { light: true });
  run(early, open - 80);
  press(early, { roll: true });
  run(early, 120);
  assert.equal(early.hunter.action, 'roll');

  const tooEarly = make();
  press(tooEarly, { light: true });
  run(tooEarly, open - 260);
  press(tooEarly, { roll: true });
  run(tooEarly, 400);
  assert.equal(tooEarly.hunter.action, 'idle');
});

test('combo léger, léger, lourd = coup final', () => {
  const w = make();
  press(w, { light: true });
  run(w, MOVES.light1.windup + MOVES.light1.active + MOVES.light1.chain - 30);
  press(w, { light: true });
  run(w, 60);
  assert.equal(w.hunter.move, 'light2');
  run(w, MOVES.light2.windup + MOVES.light2.active + MOVES.light2.chain - 100);
  press(w, { heavy: true });
  run(w, 100);
  assert.equal(w.hunter.move, 'finisher');
});

test('un coup touche une seule fois, et le lourd chargé à fond fait le double', () => {
  const w = melee();
  press(w, { light: true });
  run(w, 600);
  assert.equal(w.boss.hp, 1500 - MOVES.light1.damage);

  const charged = melee();
  press(charged, { heavy: true, heavyHeld: true });
  run(charged, 2500, { heavyHeld: true });
  assert.equal(charged.boss.hp, 1500 - MOVES.heavy.damage * 2);
});

test('sans endurance, plus de roulade ; elle remonte après un délai', () => {
  const w = make();
  w.hunter.stamina = 0;
  w.hunter.staminaWait = ticks(HUNTER.staminaDelay);
  press(w, { roll: true });
  assert.equal(w.hunter.action, 'idle');
  run(w, HUNTER.staminaDelay - 50);
  assert.equal(w.hunter.stamina, 0);
  run(w, 500);
  assert.ok(w.hunter.stamina > 15);
});
