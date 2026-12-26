import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PIECES, SETS } from '../src/content/armor.ts';
import { ARMS } from '../src/content/arsenal.ts';
import { BOSSES } from '../src/content/bosses.ts';
import { CARVE } from '../src/content/harvest.ts';
import { MATERIALS, gemOf } from '../src/content/materials.ts';
import { CHARMS } from '../src/content/trinkets.ts';
import { FLESH, FOODS, ofKind } from '../src/content/vivres.ts';
import { WEAPONS } from '../src/content/weapons.ts';
import { addLoot, carve, fleshOf, gemsOf, lucky, meat, merge, owed, readSave, same, writeSave } from '../src/loot.ts';
import { nextRandom, ticks } from '../src/math.ts';
import { record } from '../src/rank.ts';
import { type SlayerInput, carves, createSlayer, hurtSlayer, noInput, stepSlayer } from '../src/slayer.ts';

const GEMS = Object.keys(BOSSES).map(gemOf);

test('gemmes : une par monstre, et elle sert à quelque chose', () => {
  const prices = [...Object.values(ARMS), ...Object.values(PIECES), ...Object.values(CHARMS)].flatMap((x) => Object.keys(x.cost ?? {}));
  for (const gem of GEMS) assert.ok(MATERIALS[gem] && prices.includes(gem), gem);
  assert.deepEqual(Object.keys(MATERIALS).filter((m) => m.endsWith('_gemme')).sort(), [...GEMS].sort());
});

test('une gemme par set, arme comprise : sur une seule pièce d’armure, ou sur l’arme s’il n’y a pas d’armure', () => {
  const gems = (cost: Record<string, number> | null) => GEMS.reduce((n, gem) => n + (cost?.[gem] ?? 0), 0);
  for (const id of Object.keys(CHARMS)) assert.equal(gems(CHARMS[id].cost), 0, id);
  for (const foe of Object.keys(BOSSES)) {
    const armor = Object.values(PIECES).filter((p) => p.set === foe).reduce((n, p) => n + gems(p.cost), 0);
    const arms = Object.keys(ARMS).filter((id) => id.endsWith(`_${foe}`));
    assert.ok(arms.length > 0, foe);
    for (const id of arms) assert.equal(armor + gems(ARMS[id].cost), 1, `${id} et son armure`); // chaque set = une arme au choix et la panoplie
    if (foe in SETS) assert.equal(armor, 1, foe);
  }
});

test('dépecer : 17 % de gemme, 60 % du matériau principal, le reste aux autres', () => {
  const random = { seed: 7 };
  const n = 40_000;
  for (const sheet of Object.values(BOSSES)) for (const cut of ['corps', 'queue'] as const) {
    if (cut === 'queue' && !sheet.parts.some((p) => p.id === 'queue')) continue;
    const { main, others } = meat(sheet, cut);
    const seen: Record<string, number> = {};
    for (let i = 0; i < n; i++) { const m = carve(sheet, cut, nextRandom(random)); seen[m] = (seen[m] ?? 0) + 1 / n; }
    const near = (id: string, share: number) => assert.ok(Math.abs((seen[id] ?? 0) - share) < 0.012, `${sheet.id}/${cut} : ${id} ${seen[id]}`);
    near(gemOf(sheet.id), CARVE.gem);
    const rest = 1 - CARVE.gem - CARVE.main - (sheet.keeps ? CARVE.kept : 0);
    if (sheet.keeps) near(gemOf(sheet.keeps), CARVE.kept);
    near(main, CARVE.main + (rest * others.filter((m) => m === main).length) / others.length); // chez le Long, la queue donne le même matériau que le corps
    assert.ok(Object.keys(seen).every((m) => m === main || gemsOf(sheet).includes(m) || others.includes(m)));
    assert.ok(others.every((m) => MATERIALS[m]) && Boolean(MATERIALS[main]), sheet.id);
  }
  assert.equal(carve(BOSSES.vouivre, 'corps', 0.999999, true), 'vouivre_gemme');
});

test('la cinquième victoire sans gemme la donne à coup sûr ; la trouver remet le compteur à zéro', () => {
  let s = readSave(null);
  const win = (gem = false) => { s = record(s, { foe: 'crapaud', won: true, share: 1, ms: 1000, gem }); };
  for (let i = 1; i <= 4; i++) { win(); assert.ok(!owed(s, 'crapaud'), `victoire ${i}`); }
  s = record(s, { foe: 'crapaud', won: false, share: 0.5, ms: 1000 });
  assert.equal(s.dry.crapaud, 4, 'une défaite ne compte pas');
  win(true);
  assert.equal(s.dry.crapaud, 4, 'la queue vient de la donner : cette victoire ne compte pas');
  win();
  assert.ok(owed(s, 'crapaud') && !owed(s, 'vouivre'));
  s = lucky(s, 'crapaud');
  assert.deepEqual([s.dry, owed(s, 'crapaud')], [{}, false]);
});

const go = (s: ReturnType<typeof createSlayer>, input: Partial<SlayerInput> = {}, n = 1) => { let got = 0; for (let i = 0; i < n; i++) { stepSlayer(s, { ...noInput(), ...input }); got += Number(carves(s)); } return got; };
test('dépecer : l’arme se range d’abord, un seul morceau par geste, sans bouger ; un coup ou une roulade l’interrompt', () => {
  for (const weapon of Object.values(WEAPONS)) {
    const s = createSlayer(weapon, 0, 0);
    s.drawn = true;
    go(s, { carve: true });
    assert.equal(s.action, 'sheathe', weapon.id);
    assert.equal(go(s, {}, ticks(weapon.sheatheMs)), 0);
    assert.deepEqual([s.action, s.drawn], ['carve', false]);
    const { x } = s;
    assert.equal(go(s, { mx: 1 }, ticks(CARVE.ms) + 5), 1);
    assert.deepEqual([s.action, s.knife], ['idle', false]);
    assert.ok(s.x > x && s.x < x + 1, 'il n’a marché qu’une fois debout');

    go(s, { carve: true });
    go(s, {}, 20);
    hurtSlayer(s, 5, 0);
    assert.equal(go(s, {}, 200), 0, 'interrompu : rien');
    go(s, { carve: true });
    go(s, {}, 20);
    go(s, { roll: true, mx: 1 });
    assert.equal(s.action, 'roll');
    assert.equal(go(s, {}, 200), 0);
    s.drawn = true;
    go(s, { carve: true });
    go(s, { left: true }, 1);
    assert.equal(go(s, {}, 400), 0, 'il a préféré frapper');
  }
});

test('viandes : chaque monstre a la sienne, ou rien par choix ; chacune vient de plusieurs monstres', () => {
  assert.deepEqual(Object.keys(FLESH).sort(), Object.keys(BOSSES).sort());
  for (const id of ofKind('viande')) assert.ok(Object.keys(BOSSES).filter((foe) => FLESH[foe] === id).length >= 3, id);
  assert.ok(Object.values(FLESH).every((id) => id === null || FOODS[id].kind === 'viande'));
  assert.ok(new Set(Object.values(BOSSES).filter((b) => b.rank === 1).map((b) => FLESH[b.id])).size >= 3, 'un débutant en trouve déjà trois');
  assert.deepEqual([fleshOf('crapaud'), fleshOf('golem')], [{ reptile: 1 }, {}]);
});

test('vivres : gardés à part du sac ; abîmés, ignorés ; deux appareils, tout s’ajoute', () => {
  const base = { ...readSave(null), food: { rouge: 2 } };
  assert.ok(same(readSave(writeSave(base)), base) && !same(base, { ...base, food: {} }));
  assert.deepEqual(readSave('{"food":{"rouge":2000,"corne":3,"volaille":-1,"toString":2},"bag":{"rouge":4}}'), { ...readSave(null), food: { rouge: 999 } });
  assert.deepEqual(merge(base, { ...base, food: addLoot(base.food, { volaille: 1 }) }, { ...base, food: { rouge: 1 } }).food, { rouge: 1, volaille: 1 });
});
