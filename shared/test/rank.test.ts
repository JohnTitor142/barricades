import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARMS } from '../src/content/arsenal.ts';
import { BOSSES, HUNTED } from '../src/content/bosses.ts';
import { type Save, costOf, merge, readSave, same, sourceOf, writeSave } from '../src/loot.ts';
import { LEVEL_XP, OPENS, isOpen, levelOf, openFoes, rankAt, record } from '../src/rank.ts';

const NEW = readSave(null);
const win = (s: Save, foe: string, ms = 60_000) => record(s, { foe, won: true, share: 1, ms });

test('rang : celui d’un monstre est le niveau de ses armes moins un', () => {
  for (const { id, trophy, rank } of Object.values(BOSSES)) {
    const levels = Object.values(ARMS).filter((a) => Object.keys(trophy).some((m) => a.cost?.[m])).map((a) => a.level);
    assert.deepEqual([...new Set(levels)], [rank + 1], id);
    assert.ok(rank >= 1 && rank <= OPENS.length, id);
  }
});

test('rang : on ouvre tout sans jamais refaire un monstre, trois chasses par rang', () => {
  let s = NEW;
  let hunts = 0;
  assert.equal(openFoes(s).length, 3);
  while (rankAt(s.xp) < OPENS.length) {
    const before = rankAt(s.xp);
    const fresh = openFoes(s).filter((id) => !s.kills[id] && BOSSES[id].rank === before);
    for (const id of fresh.slice(0, 3)) { s = win(s, id); hunts++; }
    assert.ok(rankAt(s.xp) > before, `bloqué au rang ${before}`);
  }
  assert.equal(hunts, 9);
  assert.equal(openFoes(s).length, HUNTED.length);
});

test('rang : un monstre mis de côté ne se chasse plus, même déjà vaincu ; ce qu’on en a fait reste, et un autre donne ses matériaux', () => {
  const s = { ...NEW, xp: 5000, kills: { behemoth: 3 }, made: ['epee_behemoth'], weapon: 'epee_behemoth', bag: { cuir: 2, behemoth_gemme: 1 } };
  assert.ok(!isOpen(s, 'behemoth') && !openFoes(s).includes('behemoth'));
  assert.ok(same(readSave(writeSave(s)), s));
  assert.deepEqual(['cuir', 'behemoth_gemme'].map(sourceOf), ['minotaure', 'minotaure']);
});

test('rang : un monstre de son niveau fait passer au moins un niveau, un plus facile un niveau tout juste, une défaite moins', () => {
  assert.equal(levelOf(win(NEW, 'crapaud').xp), 2);
  const veteran = { ...NEW, xp: 700 };
  assert.equal(win(veteran, 'crapaud').xp, 800);
  assert.equal(win(veteran, 'astre').xp, 830); // plus fort que lui, chez un ami
  assert.equal(record(NEW, { foe: 'crapaud', won: false, share: 0.5, ms: 1 }).xp, 20);
  assert.ok(record(NEW, { foe: 'crapaud', won: false, share: 9, ms: 1 }).xp < LEVEL_XP);
});

test('rang : un monstre vaincu chez un ami reste ouvert ; le meilleur temps est gardé', () => {
  assert.equal(isOpen(NEW, 'phenix'), false);
  const s = win(win(win(NEW, 'phenix', 90_000), 'phenix', 70_000.4), 'phenix', 80_000);
  assert.ok(isOpen(s, 'phenix') && !isOpen(s, 'hydre'));
  assert.deepEqual([s.kills, s.best], [{ phenix: 3 }, { phenix: 70_000 }]);
  assert.ok(same(readSave(writeSave(s)), s));
});

test('rang : une sauvegarde d’avant les niveaux ouvre tout ce qu’elle avait déjà vaincu', () => {
  const old = (bag: object, made: string[] = []) => readSave(JSON.stringify({ v: 1, bag, made }));
  assert.equal(old({}).xp, 0);
  assert.equal(rankAt(old({ cuir: 3 }).xp), 1);
  assert.equal(rankAt(old({ ecaille: 1 }).xp), 2);
  assert.equal(rankAt(old({}, ['epee_long']).xp), 3, 'les matériaux sont dépensés, l’arme reste');
  assert.equal(rankAt(old({ coeur: 1 }).xp), 4);
  for (const id of Object.keys(ARMS)) if (costOf(id)) assert.ok(old({}, [id]).xp >= (OPENS[ARMS[id].level - 2] - 1) * LEVEL_XP, id);
  assert.equal(readSave(JSON.stringify({ xp: 0, bag: { coeur: 1 } })).xp, 0, 'une sauvegarde récente garde son chiffre');
  assert.equal(readSave(JSON.stringify({ xp: -4, kills: { zut: 1, tigre: -2 }, best: 3, dry: null, taught: [1, 'arc', 'arc'] })).xp, 0);
});

test('rang : deux appareils gagnent chacun de leur côté, on garde tout', () => {
  const base = win(NEW, 'crapaud', 50_000);
  const mine = { ...win(base, 'crapaud', 40_000), dry: { crapaud: 2 }, taught: ['arc'] };
  const theirs = { ...win(base, 'minotaure'), dry: { minotaure: 1 }, taught: ['epee'] };
  const all = merge(base, mine, theirs);
  assert.equal(all.xp, 390);
  assert.deepEqual(all.kills, { crapaud: 2, minotaure: 1 });
  assert.deepEqual(all.best, { crapaud: 40_000, minotaure: 60_000 });
  assert.deepEqual(all.dry, { crapaud: 2, minotaure: 1 });
  assert.deepEqual(all.taught.sort(), ['arc', 'epee']);
});
