// Des contrôles communs à tous les monstres : un nouveau n'a pas de test à écrire.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ARENA, type Boss, type Prey, beginAttack, bodyRadius, createBoss, damageOf, gazed, hurtBoss, moveBoss, rushing, tickAttack, tickShots } from '../src/boss.ts';
import { ARMS } from '../src/content/arsenal.ts';
import { type BossAttack, BOSSES } from '../src/content/bosses.ts';
import { MATERIALS, gemOf } from '../src/content/materials.ts';
import { GREATSWORD } from '../src/content/greatsword.ts';
import { BASILIC } from '../src/content/monstres/basilic.ts';
import { COCATRIX } from '../src/content/monstres/cocatrix.ts';
import { CRAPAUD } from '../src/content/monstres/crapaud.ts';
import { MINOTAURE } from '../src/content/monstres/minotaure.ts';
import { TIGRE } from '../src/content/monstres/tigre.ts';
import { MONSTRES } from '../src/content/monstres/index.ts';
import { WEAPONS } from '../src/content/weapons.ts';
import { angleDiff } from '../src/math.ts';
import { pack, packShot, unpack, unpackShot, validPose } from '../src/protocol.ts';
import { BLOCK, BOLT, POOL, type Shot, aroundBlocks, planted, shotAt } from '../src/shots.ts';
import { STONE, corrode, createSlayer, petrify, stepSlayer } from '../src/slayer.ts';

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
    if (!a.damage) continue; // un cri, un recul : rien à éviter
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
    for (const seed of [1, 2, 3, 4]) { // le troisième chasseur ne le suit pas : une ruée le laisse dans son dos ; le quatrième se glisse sur son flanc ou derrière lui
      const stay = { x: 9, y: 9 };
      const b = createBoss(sheet, seed);
      for (let t = 0; t < 90_000; t += 1000 / 60) {
        if (t > 45_000) b.hp = Math.min(b.hp, 0.4 * b.full);
        const [a, d] = [t / 4000, 12 + 11 * Math.sin(t / 2600)]; // il tourne autour, tantôt près, tantôt loin
        if (seed === 3 && t % 9000 < 17) Object.assign(stay, { x: b.x * 0.5 + 14 * Math.sin(t), y: b.y * 0.5 + 14 * Math.cos(t) });
        if (seed === 4 && t % 2500 < 17) { const side = b.facing + (Math.floor(t / 2500) % 2 ? 1.4 : 2.6); Object.assign(stay, { x: b.x + 6 * Math.sin(side), y: b.y + 6 * Math.cos(side) }); }
        const prey = seed >= 3 ? [{ id: 1, ...stay, alive: true }] : [{ id: 1, x: Math.max(-40, Math.min(40, b.x + Math.sin(a) * d)), y: Math.max(-40, Math.min(40, b.y + Math.cos(a) * d)), alive: true }];
        moveBoss(b, prey, 1000 / 60);
        if (b.attack) { used.add(b.attack.id); tickAttack(b, 1000 / 60, prey); }
        tickShots(b, 1000 / 60);
        assert.ok(Math.hypot(b.x, b.y) <= ARENA + 1 && Number.isFinite(b.facing), sheet.id);
      }
    }
    const wrecks = sheet.attacks.flatMap((a) => [a.crash, a.smash, a.swell?.into]); // il faut l'attirer dans le mur ou dans un bloc, ou le crever : tests à part
    assert.deepEqual(sheet.attacks.map((a) => a.id).filter((id) => !used.has(id) && !wrecks.includes(id)), [], `${sheet.id} : attaques jamais lancées`);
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

test('Minotaure : attiré dans le mur, il s’y assomme ; ailleurs ou de biais, non', () => {
  const ms = 1000 / 60;
  const ram = (x: number, y: number, facing: number, prey: { x: number; y: number }) => {
    const b = createBoss(MINOTAURE.sheet, 4);
    Object.assign(b, { x, y, facing });
    beginAttack(b, 'charge');
    const seen = new Set<string>();
    let open = 0;
    for (let t = 0; t < 9000 && (b.attack || !t); t += ms) {
      const p = [{ id: 1, ...prey, alive: true }];
      moveBoss(b, p, ms, false);
      if (b.attack) { seen.add(b.attack.id); if (b.attack.id === 'coince') open += ms; }
      tickAttack(b, ms, p);
    }
    assert.ok(Math.hypot(b.x, b.y) < ARENA);
    return [seen.has('coince'), open] as const;
  };
  const [stuck, open] = ram(0, ARENA - 24, 0, { x: 0, y: ARENA - 2 });
  assert.ok(stuck && open > 3000);
  assert.equal(ram(0, -10, 0, { x: 0, y: 10 })[0], false);
  assert.equal(ram(-14, ARENA - 9, Math.PI / 2, { x: 8, y: ARENA - 9 })[0], false); // presque parallèle au mur
});

test('Minotaure : qui boit loin de lui l’attire, une fois par potion, et jamais de près', () => {
  const ms = 1000 / 60;
  const answered = (d: number, drinks: boolean): number => {
    let n = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const b = createBoss(MINOTAURE.sheet, seed);
      b.cooldown = 1e9; // sans la potion, il ne ferait rien
      for (let t = 0; t < 1500 && !b.attack; t += ms) moveBoss(b, [{ id: 1, x: b.x, y: b.y + d, alive: true, drinks }], ms);
      if (b.attack) { assert.equal((b.attack as BossAttack).id, 'charge'); n++; }
    }
    return n / 200;
  };
  const share = answered(16, true);
  assert.ok(share > 0.5 && share < 0.8, `${share}`);
  assert.equal(answered(16, false), 0);
  assert.equal(answered(8, true), 0);
});

test('Minotaure : au calme deux coups au plus, en rage jusqu’à quatre ; hache fendue, plus de tourbillon', () => {
  const ms = 1000 / 60;
  const longest = (angry: boolean): number => {
    const b = createBoss(MINOTAURE.sheet, 7);
    let best = 0;
    for (let t = 0; t < 180_000; t += ms) {
      b.wear['hache'] = 1;
      Object.assign(b, angry ? { rage: true, mood: 1e9, bouts: 3 } : {});
      const p = [{ id: 1, x: 7 * Math.sin(t / 3000), y: 7 * Math.cos(t / 3000), alive: true }];
      moveBoss(b, p, ms);
      if (b.attack) { best = Math.max(best, b.step + 1); assert.ok(!['tourbillon', 'gerbe'].includes(b.attack.id)); }
      tickAttack(b, ms, p);
    }
    return best;
  };
  assert.equal(longest(false), 2);
  assert.equal(longest(true), 4);
});

/** Une attaque du Cocatrix menée jusqu'au bout, sans la suivante. */
function cock(id: string, p: Prey, each: (b: Boss) => void = () => {}): Boss {
  const ms = 1000 / 60;
  const b = createBoss(COCATRIX.sheet, 4);
  Object.assign(b, { x: 0, y: 0, facing: 0, target: p.id });
  beginAttack(b, id);
  b.keep = 1;
  for (let t = 0; t < 9000 && b.attack; t += ms) { moveBoss(b, [p], ms, false); tickAttack(b, ms, [p]); tickShots(b, ms); each(b); }
  return b;
}

test('Cocatrix : son souffle laisse trois nappes pendant 5 s, devant lui, sans danger tant qu’elles s’étalent', () => {
  const pools = new Map<number, number>(); // nappe -> ms où elle ronge
  const b = createBoss(COCATRIX.sheet, 4);
  Object.assign(b, { x: 0, y: 0, facing: 0 });
  beginAttack(b, 'souffle');
  const p = [{ id: 1, x: 0, y: 10, alive: true }];
  for (let t = 0; t < 12_000; t += 1000 / 60) {
    if (t < 4000) tickAttack(b, 1000 / 60, p);
    tickShots(b, 1000 / 60);
    for (const s of b.shots) {
      assert.equal(s.kind, 'pool');
      const at = shotAt(s);
      assert.ok(at.y > 7 && Math.abs(at.x) < 7 && (at.live ? s.age >= 500 && at.r === POOL.r : true));
      pools.set(s.id, (pools.get(s.id) ?? 0) + (at.live ? 1000 / 60 : 0));
    }
  }
  assert.equal(pools.size, 3);
  for (const ms of pools.values()) assert.ok(ms > 4300 && ms < 4700);
  assert.equal(b.shots.length, 0);
});

test('nappe : elle ronge sans tuer, et passe le réseau', () => {
  const s = createSlayer(WEAPONS.epee, 0, 0);
  for (let i = 0; i < 100; i++) corrode(s, POOL.damage);
  assert.deepEqual([s.hp, s.action], [1, 'idle']);
  const shot: Shot = { id: 3, from: 'souffle', kind: 'pool', x: 1, y: 2, tx: 3, ty: 4, age: 700 };
  assert.deepEqual(unpackShot(JSON.parse(JSON.stringify(packShot(shot))), 100), { ...shot, age: 800 });
});

test('Cocatrix : son bec reste planté si le dernier coup du picorage ne touche personne, et seulement alors', () => {
  const stuck = (struck: (b: Boss) => boolean): boolean => {
    let seen = false;
    const p: Prey = { id: 1, x: 0, y: 7, alive: true };
    cock('picorage', p, (b) => { p.struck = struck(b); seen ||= b.attack?.id === 'plante'; });
    return seen;
  };
  assert.equal(stuck(() => false), true);
  assert.equal(stuck((b) => b.time > 2250 && b.time < 2600), false);
  assert.equal(stuck((b) => b.time > 900 && b.time < 1300), true, 'touché par le premier coup, puis il a esquivé');
});

test('Cocatrix : le pas de côté le met sur le flanc sans l’éloigner, les petits bonds s’arrêtent devant sa cible', () => {
  const aside = cock('pas', { id: 1, x: 0, y: 6, alive: true });
  assert.ok(Math.abs(aside.x) > 3, `${aside.x}`);
  const gap = Math.hypot(aside.x, aside.y - 6);
  assert.ok(gap > 3 && gap < 9, `${gap}`);
  assert.ok(Math.abs(angleDiff(Math.atan2(-aside.x, 6 - aside.y), aside.facing)) < 0.8, 'il lui fait encore face');
  const far = cock('danse', { id: 1, x: 0, y: 18, alive: true });
  assert.ok(Math.abs(Math.hypot(far.x, far.y - 18) - 4) < 0.5);
});

test('Cocatrix : au calme deux coups au plus (le pas de côté n’en est pas un), en rage jusqu’à quatre ; crête brisée, plus de souffle', () => {
  const ms = 1000 / 60;
  for (const angry of [false, true]) {
    const b = createBoss(COCATRIX.sheet, 7);
    let best = 0;
    for (let t = 0, last = 0; t < 180_000; t += ms) {
      b.wear['tête'] = 1;
      Object.assign(b, angry ? { rage: true, mood: 1e9, bouts: 3 } : {});
      const p = [{ id: 1, x: 7 * Math.sin(t / 3000), y: 7 * Math.cos(t / 3000), alive: true, struck: true }];
      moveBoss(b, p, ms);
      if (b.attack && b.serial !== last) {
        last = b.serial;
        assert.notEqual(b.attack.id, 'souffle');
        best = Math.max(best, b.step + 1);
      }
      tickAttack(b, ms, p);
    }
    assert.equal(best, angry ? 4 : 2);
  }
});

/** Une attaque du Crapaud menée jusqu'au bout, suite comprise ; rend les attaques vues. */
function toad(id: string, p: Prey, each: (b: Boss) => void = () => {}): { b: Boss; seen: string[] } {
  const ms = 1000 / 60;
  const b = createBoss(CRAPAUD.sheet, 4);
  Object.assign(b, { x: 0, y: 0, facing: 0, target: p.id });
  beginAttack(b, id);
  const seen: string[] = [];
  for (let t = 0; t < 12_000 && b.attack; t += ms) {
    if (seen.at(-1) !== b.attack.id) seen.push(b.attack.id);
    moveBoss(b, [p], ms, false);
    tickAttack(b, ms, [p]);
    tickShots(b, ms);
    each(b);
  }
  return { b, seen };
}

test('Crapaud : sa langue n’enchaîne sur une goulée que s’il a attrapé quelqu’un, et il se tourne vers lui', () => {
  const p: Prey = { id: 1, x: 0, y: 12, alive: true };
  assert.deepEqual(toad('langue', p).seen, ['langue'], 'manqué : il laisse son ouverture');
  assert.deepEqual(toad('langue', p, (b) => { p.struck = b.time > 1150 && b.time < 1400; }).seen, ['langue'], 'bloqué : pas attrapé');
  const caught = toad('langue', { ...p, struck: false }, () => {}).seen;
  assert.equal(caught.length, 1);
  const prey: Prey = { id: 1, x: 0, y: 12, alive: true };
  const { seen } = toad('langue', prey, (b) => { if (b.attack?.id === 'langue' && b.time > 1150) Object.assign(prey, { reeling: b.time < 1500, y: 6.8 }); });
  assert.ok(['gobe', 'retenue'].includes(seen[1]), seen.join());
});

test('Crapaud : assez frappé pendant qu’il enfle, il crève ; deux fois plus vite pustules crevées, jamais trop tard', () => {
  const p: Prey = { id: 1, x: 0, y: 7, alive: true };
  const need = CRAPAUD.sheet.attacks.find((a) => a.id === 'gonfle')!.swell!.share;
  const popped = (share: number, at: number, dos = 0): boolean => {
    let done = false;
    const { b, seen } = toad('gonfle', p, (x) => {
      if (done || x.attack?.id !== 'gonfle' || x.time < at) return;
      done = true;
      x.wear['dos'] = dos;
      hurtBoss(x, share * x.full, 1);
    });
    assert.equal(b.shots.some((s) => s.kind === 'pool'), !seen.includes('creve') && !dos);
    return seen.includes('creve');
  };
  assert.equal(popped(need * 1.05, 1500), true);
  assert.equal(popped(need * 0.9, 1500), false);
  assert.equal(popped(need * 0.6, 1500, 1), true);
  assert.equal(popped(need * 1.05, 2450), false, 'le nuage est déjà parti');
  assert.equal(popped(need * 1.05, 100), false, 'il n’enfle pas encore');
});

test('Crapaud : ses crachats en cloche laissent une nappe où ils tombent, sauf pustules crevées', () => {
  const spilled = (dos: number): number => {
    const ids = new Set<number>();
    toad('crachat', { id: 1, x: 0, y: 20, alive: true }, (b) => { b.wear['dos'] = dos; for (const s of b.shots) if (s.kind === 'pool') ids.add(s.id); });
    return ids.size;
  };
  assert.equal(spilled(0), 3);
  assert.equal(spilled(1), 0);
});

test('Crapaud : au calme deux coups au plus, en rage jusqu’à quatre ; couronne arrachée, plus de feinte', () => {
  const ms = 1000 / 60;
  for (const angry of [false, true]) {
    let best = 0;
    for (const seed of [7, 8, 9]) {
      const b = createBoss(CRAPAUD.sheet, seed);
      for (let t = 0, last = 0; t < 180_000; t += ms) {
        b.wear['tête'] = 1;
        Object.assign(b, angry ? { rage: true, mood: 1e9, bouts: 3 } : {});
        const p = [{ id: 1, x: b.x + 7 * Math.sin(t / 3000), y: b.y + 7 * Math.cos(t / 3000), alive: true, reeling: true }];
        moveBoss(b, p, ms);
        if (b.attack && b.serial !== last) {
          last = b.serial;
          assert.notEqual(b.attack.id, 'retenue');
          best = Math.max(best, b.step + 1);
        }
        tickAttack(b, ms, p);
        tickShots(b, ms);
      }
    }
    assert.equal(best, angry ? 4 : 2);
  }
});

/** Une attaque du Tigre menée jusqu'au bout, sans la suivante. */
function tiger(id: string, p: Prey, each: (b: Boss) => void = () => {}, serial = 0): { b: Boss; seen: string[] } {
  const ms = 1000 / 60;
  const b = createBoss(TIGRE.sheet, 4);
  Object.assign(b, { x: 0, y: 0, facing: 0, target: p.id, serial });
  beginAttack(b, id);
  b.keep = 1;
  const seen: string[] = [];
  for (let t = 0; t < 9000 && (b.attack || b.shots.length); t += ms) {
    if (b.attack && seen.at(-1) !== b.attack.id) seen.push(b.attack.id);
    moveBoss(b, [p], ms, false);
    tickAttack(b, ms, [p]);
    tickShots(b, ms);
    each(b);
  }
  return { b, seen };
}

test('Tigre : l’éclair en retard tombe 1 s après, là où il a frappé ; queue tranchée, plus jamais', () => {
  for (const a of TIGRE.sheet.attacks.filter((x) => x.bolts)) for (const cut of [0, 1]) {
    const marks = new Map<number, { x: number; y: number; live: number }>();
    tiger(a.id, { id: 1, x: 0, y: 12, alive: true }, (b) => {
      b.wear['queue'] = cut;
      for (const s of b.shots) {
        const at = shotAt(s);
        const mark = marks.get(s.id) ?? { x: at.x, y: at.y, live: Infinity };
        assert.deepEqual([at.x, at.y, at.r], [mark.x, mark.y, BOLT.r], 'son cercle ne bouge pas');
        if (at.live) mark.live = Math.min(mark.live, s.age);
        marks.set(s.id, mark);
      }
    });
    assert.equal(marks.size, cut ? 0 : a.bolts!.length, a.id);
    for (const { live } of marks.values()) assert.ok(live >= BOLT.waitMs && live < BOLT.waitMs + 20);
  }
  assert.ok((BOLT.waitMs - 250) * 0.0042 > BOLT.r + 0.3, 'arme lourde sortie, on en sort en marchant');
  const shot: Shot = { id: 3, from: 'sabres', kind: 'bolt', x: 1, y: 2, tx: 3, ty: 4, age: 700 };
  assert.deepEqual(unpackShot(JSON.parse(JSON.stringify(packShot(shot))), 100), { ...shot, age: 800 });
});

test('Tigre : il rôde autour de sa cible sans s’en approcher, d’un côté puis de l’autre, et finit de face', () => {
  const p: Prey = { id: 1, x: 0, y: 12, alive: true };
  const sides = [0, 1].map((serial) => {
    const { b } = tiger('rodeur', p, (x) => { const d = Math.hypot(x.x - p.x, x.y - p.y); assert.ok(d > 7.5 && d < 13.5, `${d}`); }, serial);
    assert.ok(Math.abs(angleDiff(Math.atan2(p.x - b.x, p.y - b.y), b.facing)) < 0.3, 'de face');
    return angleDiff(Math.atan2(b.x - p.x, b.y - p.y), Math.PI);
  });
  assert.ok(Math.abs(sides[0]) > 0.6 && Math.abs(sides[1]) > 0.6 && sides[0] * sides[1] < 0, sides.join());
});

test('Tigre : assez frappé pendant qu’il rôde, il trébuche et reste ouvert deux secondes', () => {
  const need = TIGRE.sheet.attacks.find((a) => a.id === 'rodeur')!.swell!.share;
  const falls = (share: number, at: number): boolean => {
    let done = false;
    return tiger('rodeur', { id: 1, x: 0, y: 12, alive: true }, (b) => { if (!done && b.time >= at) { done = true; hurtBoss(b, share * b.full, 1); } }).seen.includes('trebuche');
  };
  assert.equal(falls(need * 1.05, 900), true);
  assert.equal(falls(need * 0.9, 900), false);
  assert.equal(falls(need * 1.05, 2000), false, 'il attaque déjà');
  assert.ok(TIGRE.sheet.attacks.find((a) => a.id === 'trebuche')!.total >= 2000);
});

test('Tigre : trois ruées croisées, il traverse sa cible à chaque fois sans que son corps la repousse', () => {
  const p: Prey = { id: 1, x: 0, y: 15, alive: true };
  const spans = TIGRE.sheet.attacks.find((a) => a.id === 'orage')!.hops!.spans;
  const past: number[] = [];
  let from: { x: number; y: number } | null = null;
  tiger('orage', p, (b) => {
    const now = b.attack && spans.some(([a, z]) => b.time >= a && b.time < z);
    if (now) { assert.equal(rushing(b), true); from ??= { x: b.x - p.x, y: b.y - p.y }; }
    else if (from) { past.push((from.x * (b.x - p.x) + from.y * (b.y - p.y)) / Math.hypot(from.x, from.y)); from = null; }
  });
  assert.equal(past.length, 3);
  for (const d of past) assert.ok(d < -4, `il s’arrête à ${d} m`);
});

test('Tigre : au calme deux coups au plus, en rage jusqu’à quatre ; sabres brisés, plus de feinte', () => {
  const ms = 1000 / 60;
  for (const angry of [false, true]) {
    let best = 0;
    for (const seed of [7, 8, 9]) {
      const b = createBoss(TIGRE.sheet, seed);
      for (let t = 0, last = 0; t < 180_000; t += ms) {
        b.wear['tête'] = 1;
        Object.assign(b, angry ? { rage: true, mood: 1e9, bouts: 3 } : {});
        const p = [{ id: 1, x: 7 * Math.sin(t / 3000), y: 7 * Math.cos(t / 3000), alive: true }];
        moveBoss(b, p, ms);
        if (b.attack && b.serial !== last) {
          last = b.serial;
          assert.notEqual(b.attack.id, 'retenus');
          best = Math.max(best, b.step + 1);
        }
        tickAttack(b, ms, p);
        tickShots(b, ms);
      }
    }
    assert.equal(best, angry ? 4 : 2);
  }
});

// ---- Basilic : les blocs de pierre et le regard ----
const T60 = 1000 / 60;
/** Le Basilic en (0, 0), tourné vers +y, lance cette attaque ; `look` est appelé à chaque pas. */
function basilisk(id: string, p: Prey, look: (b: Boss) => void = () => {}, set: (b: Boss) => void = () => {}): Boss {
  const b = createBoss(BASILIC.sheet, 3);
  Object.assign(b, { x: 0, y: 0, facing: 0, target: p.id });
  set(b);
  beginAttack(b, id);
  b.keep = 1;
  const { serial } = b;
  for (let t = 0; t < 7000 && b.attack && b.serial <= serial + 1; t += T60) {
    tickShots(b, T60);
    moveBoss(b, [p], T60, false);
    look(b);
    tickAttack(b, T60, [p]);
  }
  return b;
}
const block = (id: number, x: number, y: number): Shot => ({ id, from: 'crachat', kind: 'block', x, y: y - 1, tx: x, ty: y, age: 1000 });
const upright = (b: Boss) => b.shots.filter(planted);

test('Basilic : chaque crachat plante deux blocs derrière sa cible, quatre au plus dans l’arène', () => {
  const p: Prey = { id: 1, x: 0, y: 20, alive: true };
  const b = basilisk('crachat', p);
  assert.equal(upright(b).length, 2);
  for (const s of upright(b)) assert.ok(Math.hypot(s.tx - p.x, s.ty - p.y) > BLOCK.r + 1, 'pas sur le chasseur');
  b.shots = [1, 2, 3, 4, 5].map((i) => block(i, 6 * i - 18, 30));
  tickShots(b, T60);
  assert.deepEqual(upright(b).map((s) => s.id), [2, 3, 4, 5], 'le plus vieux s’effrite');
  tickShots(b, 60_000);
  assert.equal(upright(b).length, 4, 'ils restent');
  const seen = unpackShot(packShot(upright(b)[0]), 0);
  assert.ok(planted(seen), 'les autres pages le voient planté');
});

test('Basilic : un bloc arrête ses tirs', () => {
  const p: Prey = { id: 1, x: 0, y: 24, alive: true };
  const touched = (set: (b: Boss) => void) => { let hit = false; basilisk('crachat', p, (b) => { hit ||= b.shots.some((s) => { const at = shotAt(s); return at.live && Math.hypot(at.x - p.x, at.y - p.y) < at.r + 0.3; }); }, set); return hit; };
  assert.equal(touched(() => {}), true);
  assert.equal(touched((b) => { b.shots = [block(1, 0, 21)]; }), false);
});

test('Basilic : on ne traverse pas un bloc, on glisse le long', () => {
  const at = aroundBlocks([block(1, 0, 0)], { x: 0.5, y: 0 }, 0.3);
  assert.ok(Math.abs(Math.hypot(at.x, at.y) - BLOCK.r - 0.3) < 1e-9);
  assert.deepEqual(aroundBlocks([block(1, 0, 0)], { x: 5, y: 0 }, 0.3), { x: 5, y: 0 });
});

test('Basilic : attiré dans un bloc, il le brise et reste sonné plus de deux secondes ; à côté, il passe', () => {
  const p: Prey = { id: 1, x: 0, y: 25, alive: true };
  const run = (x: number) => { let dazed = false; const b = basilisk('ondulation', p, (b) => { dazed ||= b.attack?.id === 'sonne'; }, (b) => { b.shots = [block(1, x, 16)]; }); return { dazed, left: b.shots.length }; };
  assert.deepEqual(run(0), { dazed: true, left: 0 });
  assert.deepEqual(run(5), { dazed: false, left: 1 });
  const daze = BASILIC.sheet.attacks.find((a) => a.id === 'sonne')!;
  assert.ok(daze.total >= 2500 && !daze.damage);
});

test('Basilic : son regard ne prend que qui le regarde, à portée, sans bloc entre eux ; couronne brisée, il porte à 10 m', () => {
  const b = createBoss(BASILIC.sheet, 3);
  Object.assign(b, { x: 0, y: 0, facing: 0 });
  beginAttack(b, 'regard');
  const [toward, away] = [-Math.PI / 2, Math.PI / 2]; // cap d'un chasseur placé devant lui, en +y
  assert.equal(gazed(b, { x: 0, y: 15, facing: toward }), true);
  assert.equal(gazed(b, { x: 0, y: 15, facing: away }), false, 'de dos');
  assert.equal(gazed(b, { x: 0, y: 26, facing: toward }), false, 'trop loin');
  assert.equal(gazed(b, { x: 0, y: -8, facing: away }), false, 'derrière lui');
  b.shots = [block(1, 0, 12)];
  assert.equal(gazed(b, { x: 0, y: 15, facing: toward }), false, 'caché');
  assert.equal(gazed(b, { x: 6, y: 12, facing: toward }), true, 'mal caché');
  b.shots = [];
  b.wear['tête'] = 1;
  assert.equal(gazed(b, { x: 0, y: 12, facing: toward }), false);
  assert.equal(gazed(b, { x: 0, y: 9, facing: toward }), true);
});

test('Basilic : pétrifié, on marche deux fois moins vite pendant 3 s ; une roulade en retire une', () => {
  const still = { mx: 1, my: 0, aim: 0, roll: false, left: false, right: false, leftHeld: false, rightHeld: false, sprint: false };
  const walked = (stone: boolean) => { const s = createSlayer(GREATSWORD, 0, 0); if (stone) petrify(s); for (let i = 0; i < 60; i++) stepSlayer(s, still); return s.x; };
  assert.ok(Math.abs(walked(true) / walked(false) - STONE.speed) < 0.01);
  const s = createSlayer(GREATSWORD, 0, 0);
  petrify(s);
  assert.equal(s.stone, 180);
  stepSlayer(s, { ...still, roll: true });
  assert.ok(s.stone <= 120 && s.stone > 110);
  const ally = createSlayer(GREATSWORD, 0, 0);
  const pose = pack(s, 0, 0, false, 0);
  assert.ok(validPose(JSON.parse(JSON.stringify(pose))));
  unpack(ally, pose);
  assert.equal(ally.stone, s.stone, 'les alliés le voient');
});

test('Basilic : épines brisées, le tonneau fait moins mal et l’avalanche n’a plus qu’une vague ; volte : il finit de face', () => {
  const p: Prey = { id: 1, x: 0, y: 20, alive: true };
  const barrel = BASILIC.sheet.attacks.find((a) => a.id === 'tonneau')!;
  const drops = (worn: number) => { const b = basilisk('avalanche', p, () => {}, (x) => { x.wear.dos = worn; }); assert.equal(damageOf(b, barrel) < barrel.damage, worn === 1); return b.shotId; };
  assert.equal(drops(0), 3 + 3 + 4);
  assert.equal(drops(1), 3);
  const behind: Prey = { id: 1, x: 1, y: -7, alive: true };
  const b = basilisk('volte', behind);
  assert.ok(Math.abs(angleDiff(Math.atan2(behind.x - b.x, behind.y - b.y), b.facing)) < 0.1);
});
