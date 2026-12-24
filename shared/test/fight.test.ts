import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ATTACKS, BRUTE, CHARGE, type AttackId } from '../src/content/brute.ts';
import { idleInput } from '../src/hunter.ts';
import { ticks } from '../src/math.ts';
import { ARENA, LIVES, createWorld, startAttack, step } from '../src/world.ts';
import { duel, play, rollAt, wasHit, approach, attackLength, REACTION } from '../tools/robot.ts';

const IDS = Object.keys(ATTACKS) as AttackId[];
const gapFor = (id: AttackId) => (id === 'charge' ? 250 : 60);

for (const id of IDS) {
  test(`${ATTACKS[id].name} : rester immobile = touché (témoin)`, () => {
    assert.ok(wasHit(play(duel(id, gapFor(id)), () => idleInput())));
  });

  test(`${ATTACKS[id].name} : évitable en ne réagissant qu’après ${REACTION} ms`, () => {
    const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1]];
    let found = false;
    for (let ms = REACTION; ms <= attackLength(id) && !found; ms += 1000 / 60) {
      found = dirs.some(([mx, my]) => !rollAt(id, gapFor(id), ms, mx, my));
    }
    assert.ok(found);
  });

  test(`${ATTACKS[id].name} : au moins 100 ms de tolérance sur l’appui`, () => {
    const best = Math.max(...([[1, 0], [-1, 0], [0, 1]] as const).map(([mx, my]) => {
      let run = 0;
      let max = 0;
      for (let ms = REACTION; ms <= attackLength(id); ms += 1000 / 60) {
        run = rollAt(id, gapFor(id), ms, mx, my) ? 0 : run + 1000 / 60;
        max = Math.max(max, run);
      }
      return max;
    }));
    assert.ok(best >= 100, `${best} ms`);
  });
}

test('saut : une seule roulade, lancée dès qu’on voit la zone, ne suffit pas sans sortir de l’ombre à temps', () => {
  const still = play(duel('slam', 60), () => idleInput());
  assert.ok(wasHit(still));
  const walkOnly = play(duel('slam', 60), approach);
  const hurts = walkOnly.filter((e) => e.type === 'hurt');
  assert.equal(hurts.length, 1, 'sorti de l’ombre à pied, seule l’onde touche');
  assert.ok(hurts[0].type === 'hurt' && hurts[0].ms > ATTACKS.slam.warn);
});

test('charge contre un mur : le boss s’assomme', () => {
  const w = createWorld(1);
  w.passive = true;
  w.boss.x = 500;
  w.hunter.x = 100;
  w.hunter.grace = ticks(10000);
  startAttack(w, 'charge');
  const events = [];
  for (let i = 0; i < ticks(2000); i++) events.push(...step(w, idleInput()));
  assert.ok(events.some((e) => e.type === 'wall'));
  assert.equal(w.boss.state, 'stunned');
  assert.ok(Math.abs(w.boss.x - BRUTE.radius) < 1);
  for (let i = 0; i < ticks(CHARGE.stunMs); i++) step(w, idleInput());
  assert.equal(w.boss.state, 'idle');
});

test(`sans jouer, on perd ses ${LIVES} vies`, () => {
  const w = createWorld(3);
  for (let i = 0; i < ticks(180000) && w.status === 'fight'; i++) step(w, idleInput());
  assert.equal(w.status, 'lost');
  assert.equal(w.lives, 0);
});

test('même graine et mêmes entrées = même combat ; personne ne sort de l’arène', () => {
  const simulate = () => {
    const w = createWorld(7);
    for (let i = 0; i < 3000; i++) {
      step(w, { ...idleInput((i / 37) % 6.28), mx: Math.sin(i / 50), my: Math.cos(i / 70), roll: i % 90 === 0, light: i % 45 === 0 });
      assert.ok(w.hunter.x >= 16 && w.hunter.x <= ARENA.w - 16 && w.hunter.y >= 16 && w.hunter.y <= ARENA.h - 16);
    }
    return JSON.stringify(w);
  };
  assert.equal(simulate(), simulate());
});
