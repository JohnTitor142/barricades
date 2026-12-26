import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoss, hurtBoss, isBroken } from '../src/boss.ts';
import { BARE, LEATHER, PIECES, SETS, fullSet, kitOf } from '../src/content/armor.ts';
import { BOSSES, HUNTED, VOUIVRE } from '../src/content/bosses.ts';
import { GREATSWORD } from '../src/content/greatsword.ts';
import { CHARMS, FAMILIES } from '../src/content/trinkets.ts';
import { type SlayerInput, createSlayer, noInput, stepSlayer } from '../src/slayer.ts';
import { MATERIALS } from '../src/content/materials.ts';
import { type Save, addLoot, canMake, claim, comingSoon, gemsOf, make, merge, owns, readSave, same, takeOff, wear, writeSave } from '../src/loot.ts';

test('butin : chaque matériau existe, et peut s’obtenir si son monstre est là', () => {
  const given = HUNTED.map((id) => BOSSES[id]).flatMap((s) => [s.trophy, ...s.parts.map((p) => p.gives), ...gemsOf(s).map((gem) => ({ [gem]: 1 }))]);
  for (const loot of given) assert.ok(Object.values(loot).every((n) => n > 0) && Object.keys(loot).length > 0);
  assert.deepEqual([...new Set(given.flatMap((g) => Object.keys(g)))].sort(), Object.keys(MATERIALS).filter((id) => !MATERIALS[id].soon).sort());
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

const NEW: Save = readSave(null);

const whole = (set: string) => ({ casque: `${set}_casque`, plastron: `${set}_plastron`, bottes: `${set}_bottes` });
test('armure : au départ du cuir et aucun sort ; dès la Vouivre, chaque pièce donne le sort de son emplacement', () => {
  assert.deepEqual(kitOf(LEATHER), { ...BARE, stamina: 90, taken: 0.9, speed: 1.05 }); // l'équilibre des combats part de là
  for (const [id, p] of Object.entries(PIECES)) {
    assert.deepEqual(kitOf({ ...LEATHER, [p.slot]: id }).spells, SETS[p.set].level >= 3 ? [p.slot] : [], id);
    assert.ok(Object.keys(p.cost ?? {}).every((m) => Object.hasOwn(MATERIALS, m)), id);
    assert.equal(comingSoon(id), false, id);
  }
});

test('armure : toute panoplie protège mieux que le cuir ; celle du colosse échange les sorts contre du solide', () => {
  const taken = (set: string) => kitOf(whole(set)).taken;
  for (const set of Object.keys(SETS)) if (set !== 'cuir') assert.ok(taken(set) < taken('cuir'), set);
  assert.ok(taken('behemoth') < taken('vouivre') && kitOf(whole('behemoth')).stamina > kitOf(whole('vouivre')).stamina);
  assert.ok(taken('astre') < taken('long') && taken('long') < taken('vouivre') && taken('astre') > 0.6, 'un coup doit toujours faire mal');
});

test('panoplie : le bonus vient avec la troisième pièce', () => {
  assert.equal(kitOf(whole('behemoth')).recover, 1.15);
  assert.equal(kitOf({ ...whole('behemoth'), bottes: 'cuir_bottes' }).recover, 1);
  assert.equal(fullSet({ ...whole('long'), casque: 'vouivre_casque' }), null);
});

test('accessoires : chaque niveau fait mieux que le précédent ; on les met, on les retire, la sauvegarde suit', () => {
  const gain = (id: string) => { const k = kitOf({ ...LEATHER, [CHARMS[id].place]: id }); return k.power * k.stamina * k.heal / k.rest; };
  for (const family of Object.keys(FAMILIES)) {
    const line = Object.keys(CHARMS).filter((id) => CHARMS[id].family === family);
    assert.equal(line.length, 5);
    line.reduce((before, id) => { assert.ok(gain(id) > before, id); assert.equal(comingSoon(id), false, id); return gain(id); }, kitOf(LEATHER).stamina);
  }
  const s = make({ ...NEW, bag: { cuir: 2 } }, 'force');
  assert.deepEqual([s.bag, s.worn], [{ cuir: 1 }, { ...LEATHER, anneau: 'force' }]);
  assert.deepEqual(readSave(writeSave(s)), s);
  assert.deepEqual(takeOff(s, 'anneau').worn, LEATHER);
  assert.deepEqual(readSave('{"worn":{"anneau":"force"}}'), NEW, 'pas à lui');
  assert.deepEqual(readSave('{"made":["vie"],"worn":{"anneau":"vie"}}').worn, LEATHER, 'une amulette ne va pas au doigt');
  assert.deepEqual(merge(s, takeOff(s, 'anneau'), s).worn, LEATHER, 'retiré ici : retiré partout');
  assert.ok(!same(s, takeOff(s, 'anneau')));
});

test('ce que donne l’équipement change vraiment le combat : potion, endurance, attente des sorts', () => {
  const run = (worn: Parameters<typeof kitOf>[0], hp: number, stamina: number, input: Partial<SlayerInput>, n: number) => {
    const s = createSlayer(GREATSWORD, 0, 0, 0, kitOf(worn));
    Object.assign(s, { hp, stamina });
    for (let i = 0; i < n; i++) stepSlayer(s, { ...noInput(), ...(i ? {} : input) });
    return s;
  };
  assert.deepEqual([run(LEATHER, 40, 90, { drink: 'petite' }, 200).hp, run({ ...LEATHER, amulette: 'vie_astre' }, 40, 90, { drink: 'petite' }, 200).hp], [60, 72]);
  assert.ok(run(whole('behemoth'), 100, 10, {}, 60).stamina > run(LEATHER, 100, 10, {}, 60).stamina + 1);
  const wait = (worn: Parameters<typeof kitOf>[0]) => run(worn, 100, 80, { cast: 'plastron' }, 1).rest.plastron;
  assert.ok(Math.abs(wait({ ...whole('vouivre'), amulette: 'esprit_astre' }) / wait(whole('vouivre')) - 0.7) < 0.01);
});

test('fabriquer : il faut tout, ça se paie une fois, et on peut remettre le cuir', () => {
  const poor = { ...NEW, gold: 100, bag: { corne: 2, ecaille: 1 } };
  assert.ok(!canMake(poor, 'vouivre_casque'));
  assert.equal(make(poor, 'vouivre_casque'), poor);
  assert.equal(wear(poor, 'vouivre_casque'), poor, 'pas à lui');
  const s = make({ ...NEW, gold: 100, bag: { corne: 2, ecaille: 3 } }, 'vouivre_casque');
  assert.deepEqual(s.bag, { ecaille: 1 });
  assert.equal(s.worn.casque, 'vouivre_casque');
  assert.ok(owns(s, 'vouivre_casque') && !canMake({ ...s, gold: 999, bag: { corne: 9, ecaille: 9 } }, 'vouivre_casque'));
  assert.equal(wear(s, 'cuir_casque').worn.casque, 'cuir_casque');
});

test('sauvegarde : gardée telle quelle ; abîmée ou inconnue, elle n’empêche rien', () => {
  const s = make({ ...NEW, gold: 100, bag: { corne: 3, ecaille: 3 } }, 'vouivre_casque');
  assert.deepEqual(readSave(writeSave(s)), s);
  for (const bad of [null, '', '{', '12', 'null', '[]', '{"v":1}', '{"bag":7,"made":3,"worn":"x"}', '{"made":[null,{},"toString","cuir_casque"],"worn":{"casque":"vouivre_casque","bottes":"cuir_casque","plastron":4}}', '{"weapon":"toString"}']) assert.deepEqual(readSave(bad), NEW, String(bad));
  assert.deepEqual(readSave('{"v":1,"bag":{"corne":2,"dague":4,"ecaille":-3,"cuir":"9","membrane":1.5,"toString":3}}').bag, { corne: 2 });
  assert.equal(addLoot({ corne: 998 }, { corne: 5 }).corne, 999);
});

test('deux appareils : les gains des deux sont gardés, rien n’est compté deux fois', () => {
  const base: Save = { ...NEW, gold: 100, bag: { corne: 2, ecaille: 3 } };
  const mine = make(base, 'vouivre_casque'); // ici : heaume fabriqué
  const theirs: Save = { ...base, bag: { corne: 2, ecaille: 6, cuir: 3 }, gold: 460, weapon: 'arc' }; // ailleurs : deux victoires, à l'arc
  assert.deepEqual(merge(base, mine, theirs), { ...NEW, gold: 385, bag: { ecaille: 4, cuir: 3 }, made: ['vouivre_casque'], worn: { ...LEATHER, casque: 'vouivre_casque' }, weapon: 'arc' });
  assert.deepEqual(merge(base, base, theirs), theirs, 'rien de neuf ici');
  assert.deepEqual(merge(base, mine, base), mine, 'rien de neuf là-bas');
  const both = merge(base, mine, make(base, 'vouivre_casque'));
  assert.deepEqual([both.bag, both.made], [{}, ['vouivre_casque']], 'fabriqué des deux côtés : une seule pièce, jamais de quantité négative');
});
