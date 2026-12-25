import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARGE, DODGE, MOVES, SLAYER, type MoveId } from '../src/content/greatsword.ts';
import { msOf, ticks } from '../src/math.ts';
import { type Slayer, type SlayerInput, blade, chargeLevel, createSlayer, hurtSlayer, noInput, slayerInvincible, slayerPhase, stepSlayer } from '../src/slayer.ts';

const go = (s: Slayer, input: Partial<SlayerInput> = {}, ms = 1000 / 60) => { for (let i = 0; i < ticks(ms); i++) stepSlayer(s, { ...noInput(), ...input }); };
/** Appuie, tient `hold` ms au-delà de la préparation, relâche ; rend les dégâts de chaque frappe. */
function swing(s: Slayer, input: Partial<SlayerInput>, hold = 0): { move: MoveId | null; damage: number[] } {
  go(s, { ...input, leftHeld: hold > 0 });
  while (s.action !== 'attack') go(s);
  const move = s.move;
  while (slayerPhase(s) === 'windup') go(s, { leftHeld: hold > 0 });
  if (hold) go(s, { leftHeld: true }, hold - 1000 / 60);
  const damage: number[] = [];
  do {
    go(s);
    const b = blade(s);
    if (b) { damage.push(b.damage); s.struck.push(b.hit); }
  } while (slayerPhase(s) === 'strike');
  return { move, damage };
}
const recover = (s: Slayer) => { while (s.action === 'attack' && s.t < ticks(MOVES[s.move!].windup) + ticks(MOVES[s.move!].hits.at(-1)!.to + MOVES[s.move!].chain)) go(s); };

test('enchaînement : dégainée, puissante, vraie entaille (deux frappes)', () => {
  const s = createSlayer(0, 0);
  assert.equal(swing(s, { left: true }).move, 'draw');
  assert.ok(s.drawn);
  recover(s);
  assert.equal(swing(s, { left: true }).move, 'strong');
  recover(s);
  const last = swing(s, { left: true });
  assert.equal(last.move, 'true');
  assert.equal(last.damage.length, 2);
  assert.ok(last.damage[1] > last.damage[0]);
});

test('charge : trois niveaux, puis le coup part seul en retombant au niveau 2', () => {
  const damage = [0, 460, 1010, 1610].map((hold) => { const s = createSlayer(0, 0); return swing(s, { left: true }, hold).damage[0]; });
  assert.deepEqual(damage, CHARGE.power.map((p) => Math.round(MOVES.draw.damage * p)));
  const s = createSlayer(0, 0);
  go(s, { left: true, leftHeld: true });
  go(s, { leftHeld: true }, MOVES.draw.windup + CHARGE.max + 50);
  assert.equal(slayerPhase(s), 'strike');
  assert.equal(chargeLevel(s), 2);
});

test('charger rapporte plus par seconde que frapper sans charger', () => {
  const rate = (id: MoveId, level: number) => (MOVES[id].damage * CHARGE.power[level]) / (MOVES[id].windup + CHARGE.at[level] + MOVES[id].hits.at(-1)!.to + MOVES[id].chain);
  for (const id of ['chop', 'strong', 'true'] as const) for (const level of [1, 2, 3]) assert.ok(rate(id, level) > rate(id, level - 1), `${id} niveau ${level}`);
});

test('charge d’épaule : encaisse la moitié sans broncher et avance l’enchaînement', () => {
  const s = createSlayer(0, 0);
  go(s, { left: true, leftHeld: true });
  go(s, { leftHeld: true }, MOVES.draw.windup + 300);
  assert.equal(slayerPhase(s), 'charge');
  go(s, { right: true });
  assert.equal(s.move, 'tackle');
  assert.equal(hurtSlayer(s, 40, 0), 'armor');
  assert.equal(s.hp, SLAYER.hp - 20);
  assert.equal(s.move, 'tackle');
  recover(s);
  assert.equal(swing(s, { left: true }).move, 'strong');
});

test('engagé : ni roulade pendant la préparation ou la charge, et un coup reçu casse la charge', () => {
  const s = createSlayer(0, 0);
  go(s, { left: true, leftHeld: true });
  go(s, { leftHeld: true }, MOVES.draw.windup + 100);
  go(s, { roll: true, leftHeld: true });
  assert.equal(s.action, 'attack');
  assert.equal(hurtSlayer(s, 40, 0), 'hurt');
  assert.equal(s.charge, 0);
  assert.ok(slayerInvincible(s));
});

test('roulade après la frappe : dès le moment d’enchaîner, avec son invincibilité', () => {
  const s = createSlayer(0, 0);
  swing(s, { left: true });
  recover(s);
  const x = s.x;
  go(s, { roll: true, mx: 1 });
  assert.equal(s.action, 'roll');
  let safe = 0;
  while (s.action === 'roll') { if (slayerInvincible(s)) safe++; go(s); }
  assert.ok(Math.abs(msOf(safe) - (DODGE.iframeTo - DODGE.iframeFrom)) < 20);
  assert.ok(Math.abs(s.x - x - DODGE.distance) < 0.2);
});

test('sprinter range l’arme ; arme sortie, on marche moins vite', () => {
  const s = createSlayer(0, 0);
  s.drawn = true;
  go(s, { mx: 1 }, 1000);
  assert.ok(Math.abs(s.x - SLAYER.drawn) < 0.1);
  go(s, { mx: 1, sprint: true }, SLAYER.sheatheMs + 50);
  assert.equal(s.drawn, false);
  const x = s.x;
  go(s, { mx: 1, sprint: true }, 1000);
  assert.ok(Math.abs(s.x - x - SLAYER.sprint) < 0.1);
});

test('tant que la charge est tenue, la lame ne touche pas ; relâchée, elle touche une seule fois au bon niveau', () => {
  const s = createSlayer(0, 0);
  go(s, { left: true, leftHeld: true });
  for (let i = 0; i < ticks(MOVES.draw.windup + 1100); i++) {
    go(s, { leftHeld: true });
    assert.equal(blade(s), null, `lame active au tick ${i}`);
  }
  const damage: number[] = [];
  for (let i = 0; i < 30; i++) {
    go(s);
    const b = blade(s);
    if (b) { damage.push(b.damage); s.struck.push(b.hit); }
  }
  assert.deepEqual(damage, [Math.round(MOVES.draw.damage * CHARGE.power[2])]);
});
