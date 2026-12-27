// L'esquive qui s'use et la mise à terre.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEATHER, kitOf } from '../src/content/armor.ts';
import { BOSSES } from '../src/content/bosses.ts';
import { FELLED, TIRED } from '../src/content/weapon.ts';
import { WEAPONS } from '../src/content/weapons.ts';
import { msOf, ticks } from '../src/math.ts';
import { type Slayer, type SlayerInput, canCast, canDrink, createSlayer, grazeSlayer, hurtSlayer, noInput, options, slayerInvincible, stepSlayer, weariness } from '../src/slayer.ts';

const LANCE = WEAPONS.lance;
const EPEE = WEAPONS.epee;
const ALL = Object.values(WEAPONS);
const fresh = (weapon = EPEE, stamina = 1000) => { const s = createSlayer(weapon, 0, 0, 0, { ...kitOf(LEATHER), stamina, spells: ['casque', 'plastron', 'bottes'] }); s.drawn = true; return s; };
const step = (s: Slayer, input: Partial<SlayerInput> = {}) => stepSlayer(s, { ...noInput(), ...input });
const go = (s: Slayer, ms: number, input: Partial<SlayerInput> = {}) => { for (let i = 0; i < ticks(ms); i++) step(s, input); };
/** Roule et attend d'être libre : [geste, ms invulnérable, ms en tout, mètres]. */
function roll(s: Slayer): [string, number, number, number] {
  const x = s.x;
  step(s, { roll: true, mx: 1 });
  const { action } = s;
  let safe = Number(slayerInvincible(s));
  let n = 1;
  for (; s.action === action; n++) { step(s); safe += Number(slayerInvincible(s)); }
  return [action, Math.round(msOf(safe)), Math.round(msOf(n)), s.x - x];
}

test('trois roulades d’affilée : entière, moins protégée, puis un faux pas sans protection', () => {
  for (const w of ALL) {
    const s = fresh(w);
    const [a, b, c, d] = [roll(s), roll(s), roll(s), roll(s)];
    assert.deepEqual([a[0], b[0], c[0], d[0]], ['roll', 'roll', 'stumble', 'stumble'], w.id);
    assert.ok(Math.abs(a[1] - 250) <= 17, `${w.id} : ${a[1]} ms`);
    assert.ok(Math.abs(b[1] - 180) <= 17, `${w.id} : ${b[1]} ms`);
    assert.equal(c[1] + d[1], 0);
    assert.ok(b[2] >= a[2] + TIRED.slowMs - 17);
    assert.ok(Math.abs(a[3] - w.dodge.distance) < 0.3 && Math.abs(b[3] - a[3]) < 0.01 && c[3] < 0.6 * a[3] && c[3] > 0.5 * a[3]);
  }
});

test('une seconde sans rouler, et la roulade est de nouveau entière', () => {
  const s = fresh();
  roll(s); roll(s);
  assert.equal(weariness(s), 2);
  go(s, TIRED.restMs - 50);
  assert.equal(weariness(s), 2);
  go(s, 60);
  assert.equal(weariness(s), 0);
  assert.equal(roll(s)[1], roll(fresh())[1]);
});

test('traverser vraiment une attaque ne fatigue pas : on esquive tout un enchaînement', () => {
  for (const w of ALL) {
    const s = fresh(w);
    for (let i = 0; i < 4; i++) {
      step(s, { roll: true, mx: 1 });
      assert.equal(s.action, 'roll', `${w.id}, roulade ${i + 1}`);
      go(s, 100);
      assert.equal(grazeSlayer(s), Boolean(w.slice)); // la roulade tranchante reste propre aux lames
      grazeSlayer(s); // un seul passage compte
      while (s.action === 'roll') step(s);
      assert.equal(weariness(s), 0);
    }
  }
});

test('la roulade qui vide l’endurance essouffle : ni roulade, ni coup, ni garde pendant une seconde', () => {
  const s = fresh(LANCE, 90);
  s.stamina = 10;
  assert.equal(roll(s)[0], 'roll'); // il lui reste un souffle : on peut toujours tenter de fuir
  assert.equal(s.action, 'winded');
  for (let i = 0; i < ticks(TIRED.windedMs) - 1; i++) {
    step(s, { roll: i % 2 === 0, left: i % 2 === 1, rightHeld: true, mx: 1 });
    assert.equal(s.action, 'winded');
    assert.ok(!slayerInvincible(s));
  }
  s.buffer = null; // sans cela, le dernier appui partirait aussitôt
  go(s, 50);
  assert.equal(s.action, 'idle');
  assert.equal(weariness(s), 1);
});

test('marteler la roulade protège moins de 15 % du temps', () => {
  for (const w of ALL) {
    const s = createSlayer(w, 0, 0, 0, kitOf(LEATHER));
    let safe = 0;
    for (let i = 0; i < 1200; i++) { step(s, { roll: true, mx: 1 }); safe += Number(slayerInvincible(s)); }
    assert.ok(safe / 1200 < 0.15, `${w.id} : ${Math.round(safe / 12)} %`);
  }
});

test('gros coup : projeté, à terre, intouchable jusqu’après s’être relevé', () => {
  for (const w of ALL) {
    const s = fresh(w);
    assert.deepEqual(hurtSlayer(s, 20, Math.PI / 2, 7), { outcome: 'hurt', lost: 18 }); // veste de cuir : 10 % de moins
    assert.equal(s.action, 'felled');
    for (let i = 0; i < ticks(FELLED.ms + FELLED.graceMs) - 1; i++) {
      assert.ok(slayerInvincible(s), `${w.id} à ${Math.round(msOf(i))} ms`);
      if (s.action === 'felled') {
        assert.ok(!canCast(s, 'bottes') && !canDrink(s, 'petite') && !options(s).roll);
        step(s, { roll: true, left: true, rightHeld: true, mx: -1 });
      } else step(s);
    }
    go(s, 100);
    assert.ok(!slayerInvincible(s));
    assert.ok(Math.abs(s.y - 7) < 0.1, `projeté de ${s.y.toFixed(1)} m`);
  }
});

test('se protéger évite la chute ; garde brisée ou dernier point de vie, non', () => {
  const face = Math.PI; // le coup vient de devant lui
  const s = fresh(LANCE);
  go(s, 600, { rightHeld: true });
  assert.equal(hurtSlayer(s, 20, face, 7).outcome, 'guard');
  assert.equal(s.action, 'guard');
  s.stamina = 0;
  assert.equal(hurtSlayer(s, 20, face, 7).outcome, 'broken');
  assert.equal(s.action, 'felled');
  const dying = fresh();
  dying.hp = 1;
  assert.equal(hurtSlayer(dying, 20, 0, 7).outcome, 'dead');
  assert.equal(dying.action, 'dead');
});

test('petit coup : il bronche seulement, comme avant', () => {
  const s = fresh();
  hurtSlayer(s, 20, 0);
  assert.equal(s.action, 'hurt');
});

test('renversé par le premier coup d’une série, on ne prend pas les suivants', () => {
  const safe = FELLED.ms + FELLED.graceMs;
  for (const { id, attacks } of Object.values(BOSSES)) for (const a of attacks) {
    const beats = [...a.active.flat(), ...(a.shoots?.volleys ?? []).map((v) => v.at)];
    if (a.fells) assert.ok(Math.max(...beats) - Math.min(...beats) <= safe, `${id}, ${a.id}`);
  }
});

test('chaque monstre met à terre avec plus de la moitié des attaques qui blessent', () => {
  for (const { id, attacks } of Object.values(BOSSES)) assert.ok(attacks.filter((a) => a.fells).length > attacks.filter((a) => a.damage > 0).length / 2, id);
});
