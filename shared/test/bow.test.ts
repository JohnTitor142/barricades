import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Arrow, arrowPower, flyArrow, loose, outOfRange, relay } from '../src/arrows.ts';
import { ARENA, beginAttack, createBoss, moveBoss, rushing, tickAttack } from '../src/boss.ts';
import { VOUIVRE } from '../src/content/bosses.ts';
import { BOW } from '../src/content/bow.ts';
import { ticks } from '../src/math.ts';
import { type Slayer, type SlayerInput, blade, chargeLevel, createSlayer, noInput, slayerPhase, stepSlayer, sweep } from '../src/slayer.ts';

const TICK = 1000 / 60;
const go = (s: Slayer, input: Partial<SlayerInput> = {}, ms = TICK) => { for (let i = 0; i < ticks(ms); i++) stepSlayer(s, { ...noInput(), ...input }); };
/** Bande `hold` ms puis lâche : les flèches parties. */
function shoot(s: Slayer, press: Partial<SlayerInput>, hold = 0, aim: Partial<SlayerInput> = {}): Arrow[] {
  go(s, { ...press, ...aim, leftHeld: hold > 0 });
  while (slayerPhase(s) === 'windup') go(s, { ...aim, leftHeld: hold > 0 });
  if (hold) go(s, { ...aim, leftHeld: true }, hold);
  for (let i = 0; i < 10; i++) { const out = loose(s); if (out.length) return out; go(s, aim); }
  return [];
}
const wall = (d: number) => [{ x: d, y: 0, h: 1.5, r: 1 }];
/** Dégâts d'une flèche sur une boule dont le bord est à `d` mètres du chasseur. */
function land(a: Arrow, d: number): number {
  for (let i = 0; i < 200; i++) { const { struck, over } = flyArrow(a, TICK, wall(d + 1)); if (struck.length) return struck[0].damage; if (over) return 0; }
  return 0;
}

test('arc : plus on bande, plus ça fait mal ; ce n’est pas une lame', () => {
  const damage = [0, 400, 800, 1250].map((hold) => { const s = createSlayer(BOW, 0, 0); const [a] = shoot(s, { left: true }, hold); assert.equal(blade(s), null); assert.equal(sweep(s), null); return land(a, 14); });
  assert.deepEqual([...damage].sort((a, b) => a - b), damage);
  assert.ok(damage[3] > 3 * damage[0]);
});

test('arc : on marche en bandant, ça use l’endurance, et à sec la corde part', () => {
  const s = createSlayer(BOW, 0, 0);
  go(s, { left: true, leftHeld: true });
  go(s, { leftHeld: true, my: 1 }, 1000);
  assert.equal(slayerPhase(s), 'charge');
  assert.ok(s.y > 3, `${s.y} m`);
  assert.ok(s.stamina < 95);
  s.stamina = 3;
  go(s, { leftHeld: true }, 500);
  assert.notEqual(slayerPhase(s), 'charge');
});

test('arc : après une roulade, le tir est déjà à moitié bandé', () => {
  const s = createSlayer(BOW, 0, 0);
  go(s, { roll: true, mx: 1 });
  go(s, {}, BOW.dodge.chain);
  go(s, { left: true });
  assert.equal(s.action, 'attack');
  assert.equal(chargeLevel(s), 1);
});

test('arc : bonne distance', () => {
  const { arrows } = BOW.moves.shot;
  assert.ok(arrowPower(arrows!, 5) < 1);
  assert.equal(arrowPower(arrows!, 14), 1.3);
  assert.ok(arrowPower(arrows!, 26) < 1.3 && arrowPower(arrows!, 26) > arrowPower(arrows!, 32));
  const { arrows: near } = BOW.moves.volley;
  assert.ok(arrowPower(near!, 4) > 2 * arrowPower(near!, 20), 'la salve est faite pour le contact');
});

test('arc : la visée en hauteur décide de ce qu’on touche', () => {
  const high = [{ x: 12, y: 0, h: 9, r: 1 }];
  const hit = (pitch: number) => { const [a] = shoot(createSlayer(BOW, 0, 0), { left: true }, 0, { pitch }); for (let i = 0; i < 60; i++) { const { struck, over } = flyArrow(a, TICK, high); if (struck.length) return true; if (over) return false; } return false; };
  assert.ok(!hit(0));
  assert.ok(hit(Math.atan2(7.5, 11.4)));
  assert.ok(!hit(-0.5), 'plantée au sol');
});

test('trait perforant : plusieurs touches dans la longueur du corps, une seule pour un tir', () => {
  const body = Array.from({ length: 8 }, (_, i) => ({ x: 12 + i * 1.2, y: 0, h: 1.5, r: 1.2 }));
  const count = (first: Partial<SlayerInput>[]) => {
    const s = createSlayer(BOW, 0, 0);
    let arrows: Arrow[] = [];
    for (const press of first) { go(s, {}, 0); while (s.action === 'attack' && !loose(s).length && !arrows.length) go(s); arrows = shoot(s, press); go(s, {}, 300); }
    let n = 0;
    for (const a of arrows) for (let i = 0; i < 120; i++) { const r = flyArrow(a, TICK, body); n += r.struck.length; if (r.over) break; }
    return { n, move: s.move };
  };
  assert.deepEqual(count([{ left: true }]), { n: 1, move: 'shot' });
  assert.deepEqual(count([{ left: true }, { right: true }]), { n: 5, move: 'pierce' });
});

test('flèches d’un allié : une fois par tir, même si ses poses sautent la frappe', () => {
  for (const every of [1, 2, 6, 12]) { // une pose reçue tous les `every` ticks
    const s = createSlayer(BOW, 0, 0);
    let [done, shots, mine, last] = [false, 0, 0, -1];
    for (let i = 0; i < 1200; i++) {
      const strike = slayerPhase(s) === 'strike' ? 0 : -1;
      if (strike >= 0 && last < 0) mine++;
      last = strike;
      if (i % every === 0) { const r = relay(s, done); done = r.done; if (r.arrows.length) shots++; }
      go(s, { left: i % 90 === 0, right: i % 90 === 40, leftHeld: i % 180 < 60 });
    }
    assert.ok(mine > 10);
    assert.equal(shots, mine, `une pose tous les ${every} ticks`);
  }
});

test('salve : elle recule en tirant cinq flèches', () => {
  const s = createSlayer(BOW, 0, 0);
  assert.equal(shoot(s, { right: true }).length, 5);
  go(s, {}, 300);
  assert.ok(s.x < -2);
});

test('ruée : elle passe sur sa cible et finit derrière, sans sortir de l’arène', () => {
  for (const d of [14, 20, 30]) for (const from of [0, 70]) {
    const b = createBoss(VOUIVRE, 5);
    Object.assign(b, { x: 0, y: from, facing: from ? Math.PI : 0 });
    const prey = [{ id: 0, x: 0, y: from ? from - d : d, alive: true }];
    beginAttack(b, 'charge');
    let closest = Infinity;
    let ran = false;
    while (b.attack) {
      moveBoss(b, prey, TICK, false);
      ran ||= rushing(b);
      closest = Math.min(closest, Math.hypot(b.x - prey[0].x, b.y - prey[0].y));
      assert.ok(Math.hypot(b.x, b.y) <= ARENA - 5.9);
      tickAttack(b, TICK, prey);
    }
    assert.ok(ran && closest < 1.5, `à ${d} m : passe à ${closest.toFixed(1)} m`);
  }
});

test('ruée : face à qui reste loin, elle revient souvent, parfois plusieurs fois de suite', () => {
  const b = createBoss(VOUIVRE, 9);
  let [charges, chained, others, last] = [0, 0, 0, ''];
  const me = { id: 0, x: 0, y: 16, alive: true };
  for (let t = 0; t < 300_000; t += TICK) { // il garde ses distances en marchant arc en main, et tourne autour
    const d = Math.hypot(me.x - b.x, me.y - b.y);
    const a = Math.atan2(me.y - b.y, me.x - b.x) + (d < 16 ? 0.7 : 1.9);
    me.x += (Math.cos(a) * 5 * TICK) / 1000;
    me.y += (Math.sin(a) * 5 * TICK) / 1000;
    const k = Math.min(1, (ARENA - 1) / Math.hypot(me.x, me.y));
    me.x *= k;
    me.y *= k;
    const prey = [me];
    const { serial } = b;
    const eager = b.eager !== null;
    moveBoss(b, prey, TICK);
    if (b.serial !== serial) {
      if (b.attack!.id === 'charge') { charges++; chained += Number(eager && last === 'charge'); } else others++;
      last = b.attack!.id;
    }
    tickAttack(b, TICK, prey);
  }
  assert.ok(charges / (charges + others) > 0.3, `${charges} ruées, ${others} autres`);
  assert.ok(chained > 3 && chained < charges, `${chained} enchaînées`);
});

test('arc : tir tendu, la flèche ne tombe pas, puis s’évanouit à sa portée', () => {
  for (const press of [{ left: true }, { right: true }]) {
    const [a] = shoot(createSlayer(BOW, 0, 0), press);
    const height = a.h;
    let ms = 0;
    while (!flyArrow(a, TICK, []).over) { ms += TICK; assert.equal(a.h, height); }
    assert.ok(Math.abs(a.gone - a.sheet.range) < 1e-6, `${a.gone} m`);
    assert.ok(ms > 150, 'elle met quand même un temps à arriver');
  }
});

test('arc : le viseur « hors de portée » dit vrai, au centimètre', () => {
  const { range } = BOW.moves.shot.arrows!;
  for (const [d, reached] of [[range - 0.01, true], [range + 0.01, false]] as const) {
    const [a] = shoot(createSlayer(BOW, 0, 0), { left: true });
    assert.equal(land(a, d) > 0, reached, `${d} m`);
    assert.equal(outOfRange(a.sheet, d), !reached);
  }
});
