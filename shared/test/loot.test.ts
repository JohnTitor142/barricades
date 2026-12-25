import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoss, hurtBoss, isBroken } from '../src/boss.ts';
import { BOSSES, VOUIVRE } from '../src/content/bosses.ts';
import { MATERIALS } from '../src/content/materials.ts';
import { addLoot, claim, readBag, writeBag } from '../src/loot.ts';

test('butin : chaque matériau existe et peut s’obtenir', () => {
  const given = Object.values(BOSSES).flatMap((s) => [s.trophy, ...s.parts.map((p) => p.gives)]);
  for (const loot of given) assert.ok(Object.values(loot).every((n) => n > 0) && Object.keys(loot).length > 0);
  assert.deepEqual([...new Set(given.flatMap((g) => Object.keys(g)))].sort(), Object.keys(MATERIALS).sort());
});

test('butin : une partie cassée paie une seule fois, la victoire aussi', () => {
  const b = createBoss(VOUIVRE, 1);
  const paid = new Set<string>();
  const now = () => claim(VOUIVRE, (p) => isBroken(b, p), b.hp <= 0, paid);
  assert.deepEqual(now(), {});
  const queue = VOUIVRE.parts.find((p) => p.id === 'queue')!;
  hurtBoss(b, b.full * queue.share + 1, 1, { part: 'queue', back: false });
  assert.deepEqual(now(), queue.gives);
  assert.deepEqual(now(), {});
  // Le coup qui le tue casse aussi une partie : les deux comptent.
  b.hp = 10;
  b.wear.ailes = 0.999;
  hurtBoss(b, 50, 1, { part: 'ailes', back: false });
  assert.deepEqual(now(), addLoot(VOUIVRE.parts.find((p) => p.id === 'ailes')!.gives, VOUIVRE.trophy));
  assert.deepEqual(now(), {});
});

test('sac : gardé tel quel ; un texte abîmé ou inconnu n’empêche rien', () => {
  const bag = addLoot({ corne: 2 }, { corne: 1, ecaille: 3 });
  assert.deepEqual(bag, { corne: 3, ecaille: 3 });
  assert.deepEqual(readBag(writeBag(bag)), bag);
  for (const bad of [null, '', '{', '12', 'null', '[]', '{"v":1}', '{"bag":7}']) assert.deepEqual(readBag(bad), {}, String(bad));
  assert.deepEqual(readBag('{"v":1,"bag":{"corne":2,"dague":4,"ecaille":-3,"cuir":"9","membrane":1.5,"toString":3}}'), { corne: 2 });
  assert.equal(addLoot({ corne: 998 }, { corne: 5 }).corne, 999);
});
