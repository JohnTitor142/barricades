// Des contrôles communs à tous les monstres : un nouveau n'a pas de test à écrire.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ARENA, bodyRadius, createBoss, moveBoss, tickAttack, tickShots } from '../src/boss.ts';
import { ARMS } from '../src/content/arsenal.ts';
import { BOSSES } from '../src/content/bosses.ts';
import { MATERIALS, gemOf } from '../src/content/materials.ts';
import { MONSTRES } from '../src/content/monstres/index.ts';

const ASSETS = new URL('../../client/src/maquette3d/assets/', import.meta.url);

test('monstres : une fiche, un modèle et des matériaux à soi pour chacun', () => {
  assert.equal(new Set(MONSTRES.map((m) => m.sheet.id)).size, MONSTRES.length);
  assert.equal(new Set(MONSTRES.flatMap((m) => Object.keys(m.materials))).size, MONSTRES.flatMap((m) => Object.keys(m.materials)).length);
  for (const { sheet, materials } of MONSTRES) {
    assert.ok(existsSync(new URL(`monstres/${sheet.id}.glb`, ASSETS)), `${sheet.id} : modèle absent`);
    const given = [sheet.trophy, ...sheet.parts.map((p) => p.gives), { [gemOf(sheet.id)]: 1 }].flatMap((bag) => Object.keys(bag));
    assert.deepEqual([...new Set(given)].sort(), [...Object.keys(materials), ...(sheet.keeps ? Object.keys(BOSSES[sheet.keeps].trophy) : [])].sort(), `${sheet.id} : ses matériaux sont ceux qu'il donne`);
    for (const [id, m] of Object.entries(materials)) assert.ok(id.startsWith(`${sheet.id}_`) ? m.look : ['long', 'astre'].includes(sheet.id), id); // ces deux-là avaient déjà leurs matériaux
  }
});

test('monstres : des faiblesses à exploiter, des parties à casser, des points de vie raisonnables', () => {
  for (const { sheet } of MONSTRES) {
    const { id, weak, frail, parts, hp, size } = sheet;
    assert.equal(Object.values(weak).filter((s) => s === 3).length, 1, `${id} : un élément qu'il craint vraiment`);
    assert.ok(Object.values(weak).includes(0) && Math.max(...Object.values(frail)) === 3, `${id} : une immunité, et une altération qui marche bien`);
    assert.ok(parts.length >= 2 && parts.length <= 3 && parts.every((p) => p.share >= 0.08 && p.share <= 0.22), `${id} : 2 ou 3 parties`);
    assert.ok(hp >= 2500 && hp <= 12_000 && size >= 1 && size <= 3.2, id);
  }
});

test('monstres : chaque attaque prévient, et laisse le temps de frapper après', () => {
  for (const { sheet } of MONSTRES) for (const a of sheet.attacks) {
    const what = `${sheet.id}/${a.id}`;
    if (a.id === sheet.rage?.cry) continue;
    const starts = a.active.length ? a.active.map(([from]) => from) : a.shoots!.volleys.map((v) => v.at);
    assert.ok(starts[0] >= 750, `${what} : le premier coup part trop tôt`);
    if (!a.flight) starts.forEach((from, i) => { // il ne vise plus : on sait où le coup va tomber
      if (a.active.length) for (let ms = Math.max(from - 340, i ? a.active[i - 1][1] : 0); ms <= a.active[i][1]; ms += 10) assert.ok(!a.aims(ms), `${what} : vise encore à ${ms} ms, trop près du coup`);
    });
    const last = Math.max(0, ...a.active.map(([, to]) => to), ...(a.shoots?.volleys ?? []).map((v) => v.at));
    assert.ok(a.total - last >= 1200, `${what} : pas de quoi le punir`);
    assert.ok(a.damage >= 10 && a.damage <= 45, `${what} : ${a.damage} dégâts`);
    if (a.flight) assert.ok(a.flight.to - a.flight.lock >= 450 && a.active[0][0] >= a.flight.to - 60, `${what} : l'ombre doit se figer 450 ms avant la chute`);
    if (a.rest) assert.ok(a.rest.at >= last && a.rest.at + a.rest.ms < a.total, `${what} : repos mal placé`);
  }
});

test('monstres : en trois minutes de combat, chacun se sert de toutes ses attaques et reste dans l’arène', () => {
  for (const { sheet } of MONSTRES) {
    const used = new Set<string>();
    for (const seed of [1, 2]) {
      const b = createBoss(sheet, seed);
      for (let t = 0; t < 90_000; t += 1000 / 60) {
        if (t > 45_000) b.hp = Math.min(b.hp, 0.4 * b.full);
        const [a, d] = [t / 4000, 12 + 11 * Math.sin(t / 2600)]; // il tourne autour, tantôt près, tantôt loin
        const prey = [{ id: 1, x: Math.max(-40, Math.min(40, b.x + Math.sin(a) * d)), y: Math.max(-40, Math.min(40, b.y + Math.cos(a) * d)), alive: true }];
        moveBoss(b, prey, 1000 / 60);
        if (b.attack) { used.add(b.attack.id); tickAttack(b, 1000 / 60, prey); }
        tickShots(b, 1000 / 60);
        assert.ok(Math.hypot(b.x, b.y) <= ARENA + 1 && Number.isFinite(b.facing), sheet.id);
      }
    }
    assert.deepEqual(sheet.attacks.map((a) => a.id).filter((id) => !used.has(id)), [], `${sheet.id} : attaques jamais lancées`);
  }
});

test('menu : chaque arme, chaque matériau et chaque monstre a son image (node tools/icones.mjs)', () => {
  const places = (file: string) => (JSON.parse(readFileSync(new URL(file, ASSETS), 'utf8')) as { places: Record<string, unknown> }).places;
  assert.deepEqual([...Object.keys(ARMS), ...Object.keys(MATERIALS)].filter((id) => !places('icones.json')[id]), []);
  assert.deepEqual(Object.keys(BOSSES).filter((id) => !places('portraits.json')[id]), []);
});

test('collé à lui, on n’est jamais tranquille : tous attaquent encore, où qu’on se tienne', () => {
  const ms = 1000 / 60;
  for (const [id, sheet] of Object.entries(BOSSES)) for (let k = 0; k < 4; k++) {
    const b = createBoss(sheet, 5 + k);
    b.facing = (k * Math.PI) / 2;
    const p = { id: 1, x: b.x, y: b.y + bodyRadius(b), alive: true };
    let quiet = 0;
    for (let t = 0; t < 20_000; t += ms) {
      moveBoss(b, [p], ms);
      if (b.attack) { tickAttack(b, ms, [p]); quiet = 0; } else quiet += ms;
      assert.ok(quiet < 7000, `${id} : 7 s sans rien faire, au contact`);
      const d = Math.hypot(p.x - b.x, p.y - b.y) || 1; // son corps le repousse, il reste collé
      Object.assign(p, { x: b.x + ((p.x - b.x) / d) * bodyRadius(b), y: b.y + ((p.y - b.y) / d) * bodyRadius(b) });
    }
  }
});
