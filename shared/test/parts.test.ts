import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Boss, beginAttack, createBoss, hurtBoss, isBroken, moveBoss, tickAttack } from '../src/boss.ts';
import { VOUIVRE } from '../src/content/bosses.ts';
import { stunned } from '../src/stagger.ts';

const T = 1000 / 60;
const at = (part: string) => ({ part, back: false });
const need = (b: Boss, part: string) => Math.ceil(b.full * b.sheet.parts.find((p) => p.id === part)!.share);

test('partie cassable : elle cède sous assez de dégâts, une seule fois, et le fait chanceler', () => {
  for (const { id } of VOUIVRE.parts) {
    const b = createBoss(VOUIVRE, 1);
    beginAttack(b, 'cleave');
    b.stagger.buildup = -1e6; // on ne mesure pas l'étourdissement
    assert.equal(hurtBoss(b, need(b, id) - 2, 1, at(id)), false);
    assert.ok(!isBroken(b, id) && b.attack);
    assert.equal(hurtBoss(b, 50, 1, at('corps')), false, 'frapper ailleurs ne compte pas');
    assert.equal(hurtBoss(b, 2, 1, at(id)), true);
    assert.ok(isBroken(b, id) && !b.attack && stunned(b.stagger));
    assert.equal(b.stagger.stuns, 0, 'ce n’est pas un étourdissement : le prochain ne coûte pas plus cher');
    let ms = 0;
    for (; stunned(b.stagger); ms += T) moveBoss(b, [{ id: 1, x: 0, y: 9, alive: true }], T);
    assert.ok(ms > 2000 && ms < 3000);
    assert.equal(hurtBoss(b, need(b, id), 1, at(id)), false, 'déjà cassée');
  }
});

test('partie cassable : à plusieurs, elle tient d’autant plus longtemps', () => {
  const b = createBoss(VOUIVRE, 1, 4, 3);
  hurtBoss(b, need(createBoss(VOUIVRE, 1), 'queue') * 2, 1, at('queue'));
  assert.ok(Math.abs(b.wear.queue - 2 / 3) < 0.01);
});

test('partie cassée en plein vol : il ne tombe pas, il finit son piqué', () => {
  const b = createBoss(VOUIVRE, 1);
  beginAttack(b, 'dive');
  b.time = 2000;
  assert.equal(hurtBoss(b, need(b, 'ailes'), 1, at('ailes')), false);
  assert.ok(isBroken(b, 'ailes') && b.attack?.id === 'dive');
});

/** Ce qu'il lance en 6 minutes contre un joueur qui se tient à toutes les distances, tour à tour. */
function chosen(broken: string[]): Map<string, number> {
  const seen = new Map<string, number>(); // attaque -> distance la plus grande
  for (let seed = 1; seed <= 6; seed++) {
    const b = createBoss(VOUIVRE, seed);
    for (const id of broken) b.wear[id] = 1;
    const prey = [{ id: 1, x: 0, y: 12, alive: true }];
    let before = 0;
    for (let t = 0; t < 60_000; t += T) {
      const d = [3, 8, 12, 25][Math.floor(t / 7000) % 4];
      const l = Math.hypot(prey[0].x - b.x, prey[0].y - b.y) || 1;
      const k = Math.max(-7 * 0.0167, Math.min(7 * 0.0167, d - l)) / l;
      prey[0].x += (prey[0].x - b.x) * k;
      prey[0].y += (prey[0].y - b.y) * k;
      moveBoss(b, prey, T);
      if (b.attack && b.serial !== before) { before = b.serial; seen.set(b.attack.id, Math.max(seen.get(b.attack.id) ?? 0, Math.hypot(prey[0].x - b.x, prey[0].y - b.y))); }
      tickAttack(b, T, prey);
    }
  }
  return seen;
}
test('ailes déchirées : plus de piqué ; queue tranchée : cleave de près seulement ; le reste demeure', () => {
  const whole = chosen([]);
  assert.equal(whole.size, VOUIVRE.attacks.filter((a) => !a.after && a.id !== 'fury').length);
  assert.ok(whole.get('cleave')! > 10);
  const hurt = chosen(['ailes', 'queue']);
  assert.deepEqual([...whole.keys()].filter((id) => !hurt.has(id)), ['dive']);
  assert.ok(hurt.get('cleave')! < 9.5);
});
