import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoss, hurtBoss } from '../src/boss.ts';
import { BOSSES } from '../src/content/bosses.ts';
import { newTally, ownOf, strike, takeOwn } from '../src/tally.ts';

test('bilan : dégâts réels, plus gros coup, tête, partie cassée une seule fois', () => {
  const b = createBoss(BOSSES.vouivre, 1);
  const t = newTally();
  const hit = (part: string, damage: number, burst = false) => strike(t, b, part, burst, () => { hurtBoss(b, damage, 0, { part, back: false, burst }); });
  hit('tête', 100);
  const share = Math.ceil(b.full * b.sheet.parts.find((p) => p.id === 'queue')!.share);
  hit('queue', share);
  hit('queue', 50);
  assert.deepEqual([t.dealt, t.top, t.heads, t.broken, t.bursts], [150 + share, share, 1, 1, 0]);
  b.hp = 30;
  hit('corps', 500, true); // il ne lui restait que 30
  assert.deepEqual([t.dealt, t.top, t.bursts], [180 + share, share, 1]);
});

test('bilan : ce que la page annonce est recopié, un message faux est ignoré', () => {
  const [mine, seen] = [newTally(), newTally()];
  Object.assign(mine, { perfect: 2, dodges: 3, hits: 4, taken: 55.4, potions: 1, dealt: 999 });
  assert.ok(takeOwn(seen, ownOf(mine)));
  assert.deepEqual([seen.perfect, seen.dodges, seen.hits, seen.taken, seen.potions, seen.dealt], [2, 3, 4, 55, 1, 0]);
  for (const bad of [null, [1, 2], [1, 2, 3, 4, -1], [1, 2, 3, 4, 'x'], [1, 2, 3, 4, 1e9]]) assert.equal(takeOwn(seen, bad), false);
});
