import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DRINK, FLASKS, POTIONS } from '../src/content/potions.ts';
import { SPELLS } from '../src/content/spells.ts';
import { SLAYER } from '../src/content/weapon.ts';
import { WEAPONS } from '../src/content/weapons.ts';
import { kitOf } from '../src/content/armor.ts';
import { ticks } from '../src/math.ts';
import { pack, unpack, validPose } from '../src/protocol.ts';
import { type Slayer, type SlayerInput, canDrink, createSlayer, hurtSlayer, noInput, stepSlayer } from '../src/slayer.ts';

const go = (s: Slayer, input: Partial<SlayerInput> = {}, ms = 1000 / 60) => { for (let i = 0; i < ticks(ms); i++) stepSlayer(s, { ...noInput(), ...input }); };
const wounded = (weapon = WEAPONS.epee, hp = 10) => Object.assign(createSlayer(weapon, 0, 0), { hp });

test('potions : 2 s à boire, soin petit à petit, 20 % et 35 %, sans dépasser le maximum', () => {
  for (const flask of FLASKS) {
    const s = wounded();
    go(s, { drink: flask });
    assert.equal(s.action, 'drink');
    assert.equal(s.flasks[flask], POTIONS[flask].count - 1);
    go(s, {}, DRINK.ms / 2);
    const half = s.hp - 10;
    assert.ok(Math.abs(half - (SLAYER.hp * POTIONS[flask].heal) / 2) <= 1, `à mi-chemin : ${half}`);
    while (s.action === 'drink') go(s);
    assert.equal(s.hp, 10 + Math.round(SLAYER.hp * POTIONS[flask].heal));
  }
  const s = wounded(WEAPONS.epee, 95);
  go(s, { drink: 'grande' }, DRINK.ms + 100);
  assert.equal(s.hp, SLAYER.hp);
  assert.ok(!canDrink(s, 'petite'), 'en pleine forme, on ne gâche pas');
});

test('potions : arme sortie, il la range d’abord ; il marche lentement en buvant', () => {
  for (const weapon of Object.values(WEAPONS)) {
    const s = wounded(weapon);
    s.drawn = true;
    go(s, { drink: 'petite' });
    assert.equal(s.action, 'sheathe', weapon.id);
    assert.equal(s.flasks.petite, 10, 'pas encore entamée');
    go(s, {}, weapon.sheatheMs);
    assert.equal(s.action, 'drink', weapon.id);
    assert.equal(s.drawn, false);
    const { x } = s;
    go(s, { mx: 1 }, 1000);
    assert.ok(Math.abs(s.x - x - DRINK.speed * s.kit.speed) < 0.1);
  }
});

test('potions : un coup interrompt, ce qui est bu reste acquis ; la roulade et l’Envol aussi', () => {
  const hurt = wounded(WEAPONS.epee, 50);
  go(hurt, { drink: 'grande' });
  go(hurt, {}, 1000);
  const before = hurt.hp;
  assert.ok(before > 60);
  hurtSlayer(hurt, 10, 0);
  assert.equal(hurt.action, 'hurt');
  go(hurt, {}, 2500);
  assert.equal(hurt.hp, before - 9, 'plus de soin après le coup');
  assert.equal(hurt.flasks.grande, 9);

  const roller = wounded();
  go(roller, { drink: 'grande' }, 200);
  go(roller, { roll: true, mx: 1 });
  assert.equal(roller.action, 'roll');
  go(roller, {}, 1500);
  assert.equal(roller.action, 'idle');

  const flyer = Object.assign(createSlayer(WEAPONS.epee, 0, 0, 0, kitOf({ casque: 'cuir_casque', plastron: 'cuir_plastron', bottes: 'vouivre_bottes' })), { hp: 10 });
  go(flyer, { drink: 'petite' }, 200);
  go(flyer, { cast: 'bottes' });
  assert.equal(flyer.action, 'vault');
  assert.ok(flyer.rest.bottes > ticks(SPELLS.bottes.cooldownMs) - 5);
});

test('potions : jamais en plein coup ; ranger puis frapper annule sans rien perdre ; à zéro, plus rien', () => {
  const s = wounded();
  go(s, { left: true }, 100);
  assert.ok(!canDrink(s, 'petite'));
  const change = wounded(WEAPONS.lames);
  change.drawn = true;
  go(change, { drink: 'petite' }, 50);
  go(change, { left: true });
  assert.equal(change.action, 'attack');
  go(change, {}, 3000);
  assert.deepEqual([change.action, change.flasks.petite, change.hp], ['idle', 10, 10]);
  const dry = wounded();
  dry.flasks.petite = 0;
  go(dry, { drink: 'petite' });
  assert.equal(dry.action, 'idle');
});

test('réseau : un allié qui boit est vu comme tel', () => {
  const s = wounded();
  go(s, { drink: 'petite' }, 300);
  const p = pack(s, 0, 0, false, 0);
  assert.ok(validPose(JSON.parse(JSON.stringify(p))));
  const seen = createSlayer(WEAPONS.epee, 0, 0);
  unpack(seen, p);
  assert.equal(seen.action, 'drink');
});
