import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoss, hearRoar, hurtBoss } from '../src/boss.ts';
import { BARE, kitOf } from '../src/content/armor.ts';
import { BOSSES, VOUIVRE } from '../src/content/bosses.ts';
import { GREATSWORD } from '../src/content/greatsword.ts';
import { LANCE } from '../src/content/lance.ts';
import { ROAR, SCALES, SPELLS, VAULT } from '../src/content/spells.ts';
import { TWINBLADES } from '../src/content/twinblades.ts';
import type { Weapon } from '../src/content/weapon.ts';
import { ticks } from '../src/math.ts';
import { pack, unpack, validPose } from '../src/protocol.ts';
import { type Slayer, type SlayerInput, airborne, canCast, createSlayer, heightOf, hurtSlayer, noInput, roars, slayerInvincible, slayerPhase, stepSlayer } from '../src/slayer.ts';
import { gauge, stunned } from '../src/stagger.ts';

/** Il porte les trois pièces à sorts. */
const ready = (weapon: Weapon, x = 0, y = 0) => createSlayer(weapon, x, y, 0, { ...kitOf({ casque: 'vouivre_casque', plastron: 'vouivre_plastron', bottes: 'vouivre_bottes' }), taken: 1 });
const go = (s: Slayer, input: Partial<SlayerInput> = {}, ms = 1000 / 60) => { for (let i = 0; i < ticks(ms); i++) stepSlayer(s, { ...noInput(), ...input }); };

test('rugissement : un seul instant porte, on ne bouge pas, puis il faut attendre', () => {
  const s = ready(GREATSWORD);
  go(s, { cast: 'casque' });
  assert.equal(s.action, 'cast');
  let heard = 0;
  for (let i = 0; i < ticks(ROAR.castMs); i++) { heard += Number(roars(s)); go(s, { mx: 1 }); }
  assert.equal(heard, 1);
  assert.ok(s.x < 0.2, 'immobile pendant le cri');
  assert.equal(s.action, 'idle');
  go(s, { cast: 'casque' });
  assert.equal(s.action, 'idle', 'pas encore rechargé');
  go(s, {}, SPELLS.casque.cooldownMs);
  go(s, { cast: 'casque' });
  assert.equal(s.action, 'cast');
});

test('rugissement : un quart de la jauge, à portée seulement, sans jamais étourdir à lui seul', () => {
  const b = createBoss(VOUIVRE, 1);
  assert.ok(!hearRoar(b, 0, 40), 'trop loin');
  assert.equal(gauge(b.stagger, b.rules), 0);
  assert.ok(hearRoar(b, 0, 8));
  assert.ok(Math.abs(gauge(b.stagger, b.rules) - ROAR.fill) < 1e-9);
  for (let i = 0; i < 6; i++) hearRoar(b, 0, 8);
  assert.equal(gauge(b.stagger, b.rules), 1);
  assert.ok(!stunned(b.stagger));
  assert.ok(hurtBoss(b, 10, 0, { part: 'tête', back: false }), 'jauge pleine : le coup à la tête l’étourdit');
  assert.ok(!hearRoar(b, 0, 8), 'à terre, il n’entend pas');
});

test('écailles : 30 % de dégâts en moins, à chaque coup, pendant 2,5 s', () => {
  const s = ready(GREATSWORD);
  go(s, { left: true, leftHeld: true });
  go(s, { leftHeld: true }, 700);
  const { charge } = s;
  go(s, { leftHeld: true, cast: 'plastron' });
  assert.ok(slayerPhase(s) === 'charge' && s.charge > charge, 'la charge continue');
  assert.deepEqual(hurtSlayer(s, 40, 0), { outcome: 'hurt', lost: 28 });
  assert.equal(hurtSlayer(s, 40, 0).lost, 28, 'elles ne partent pas au premier coup');
  go(s, {}, SCALES.ms + 20);
  assert.equal(hurtSlayer(s, 40, 0).lost, 40);
  const lance = ready(LANCE);
  go(lance, { cast: 'plastron' });
  go(lance, { rightHeld: true }, 400);
  hurtSlayer(lance, 40, Math.PI);
  assert.ok(Math.abs(lance.stamina - (BARE.stamina - 28 * LANCE.guard!.cost)) < 0.01, 'un coup allégé coûte moins à la garde');
});

test('envol : 8 m dans la direction voulue, en l’air presque tout du long, puis il enchaîne', () => {
  for (const weapon of [GREATSWORD, TWINBLADES, LANCE]) {
    const s = ready(weapon);
    go(s, { cast: 'bottes', mx: 1 });
    let air = 0;
    let top = 0;
    while (s.action === 'vault') { air += Number(airborne(s)); top = Math.max(top, heightOf(s)); go(s); }
    assert.ok(Math.abs(s.x - VAULT.distance) < 0.3, `${weapon.id} : ${s.x.toFixed(2)} m`);
    assert.equal(air, ticks(VAULT.toMs) - ticks(VAULT.fromMs));
    assert.ok(top > 3);
    assert.ok(!slayerInvincible(s), 'en l’air, il n’est pas intouchable');
    go(s, {}, SPELLS.bottes.cooldownMs);
    go(s, { cast: 'bottes' });
    go(s, {}, VAULT.chainMs - 60);
    go(s, { left: true });
    go(s, {}, 60);
    assert.equal(s.action, 'attack', 'il retombe en frappant');
  }
});

test('quand lancer : en pleine préparation à la grande épée, tout sauf le cri ; jamais à terre ; jamais sans la pièce', () => {
  const s = ready(GREATSWORD);
  go(s, { left: true }, 100);
  assert.deepEqual([canCast(s, 'casque'), canCast(s, 'plastron'), canCast(s, 'bottes')], [false, true, true], 'l’Envol coupe tout');
  go(s, { cast: 'bottes', mx: 1 });
  assert.equal(s.action, 'vault');
  assert.ok(!canCast(s, 'bottes'));
  hurtSlayer(s, 500, 0);
  assert.equal(s.action, 'dead');
  assert.ok(!canCast(s, 'plastron'));
  const novice = createSlayer(GREATSWORD, 0, 0);
  go(novice, { cast: 'bottes' });
  assert.equal(novice.action, 'idle');
});

test('ce qui rase le sol : queue, souffle, poings ; ni morsure, ni jet, ni piqué', () => {
  const low = [BOSSES.vouivre, BOSSES.behemoth].flatMap((b) => b.attacks).filter((a) => a.low).map((a) => a.id);
  assert.deepEqual(low.sort(), ['cleave', 'gust', 'lash', 'slam', 'stomp', 'tail']);
});

test('réseau : un allié qui bondit sous ses écailles est vu comme tel', () => {
  const s = ready(LANCE, 3, 4);
  go(s, { cast: 'plastron' });
  go(s, { cast: 'bottes' });
  go(s, {}, 200);
  const p = pack(s, 0, 0, false, 0);
  assert.ok(validPose(JSON.parse(JSON.stringify(p))));
  const seen = createSlayer(LANCE, 0, 0);
  unpack(seen, p);
  assert.equal(seen.action, 'vault');
  assert.equal(seen.shell, s.shell);
  assert.ok(airborne(seen));
});
