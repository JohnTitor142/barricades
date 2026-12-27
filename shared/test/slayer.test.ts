import assert from 'node:assert/strict';
import { pack, unpack, validPose } from '../src/protocol.ts';
import { test } from 'node:test';
import { BOW } from '../src/content/bow.ts';
import { GREATSWORD } from '../src/content/greatsword.ts';
import { LANCE } from '../src/content/lance.ts';
import { TWINBLADES } from '../src/content/twinblades.ts';
import { BARE } from '../src/content/armor.ts';
import { SLOTS } from '../src/content/spells.ts';
import { SLAYER, type Weapon } from '../src/content/weapon.ts';
import { msOf, ticks } from '../src/math.ts';
import { dry, type Slayer, type SlayerInput, blade, chargeLevel, feed, grazeSlayer, createSlayer as create, guarding, hurtSlayer, noInput, options, slayerInvincible, slayerPhase, stepSlayer } from '../src/slayer.ts';

const { moves: MOVES, dodge: DODGE, charge } = GREATSWORD;
const CHARGE = charge!;
/** Une armure neutre : ni bonus, ni malus, tous les sorts. */
const PLAIN = { ...BARE, stamina: 100, spells: SLOTS };
const createSlayer = (w: Weapon, x: number, y: number) => create(w, x, y, 0, PLAIN);
const dealt = (x: number) => Math.round(SLAYER.power * x);
const WEAPONS = [GREATSWORD, TWINBLADES, LANCE, BOW];
const go = (s: Slayer, input: Partial<SlayerInput> = {}, ms = 1000 / 60) => { for (let i = 0; i < ticks(ms); i++) stepSlayer(s, { ...noInput(), ...input }); };
/** Appuie, tient `hold` ms au-delà de la préparation, relâche ; rend les dégâts de chaque frappe. */
function swing(s: Slayer, input: Partial<SlayerInput>, hold = 0): { move: string | null; damage: number[] } {
  go(s, { ...input, leftHeld: hold > 0 });
  while (s.action !== 'attack') go(s);
  const move = s.move;
  while (slayerPhase(s) === 'windup') go(s, { leftHeld: hold > 0 });
  if (hold) go(s, { leftHeld: true }, hold - 1000 / 60);
  const damage: number[] = [];
  do {
    go(s);
    const b = blade(s);
    if (b) { damage.push(b.damage); s.struck.push(b.hit); }
  } while (slayerPhase(s) === 'strike');
  return { move, damage };
}
const recover = (s: Slayer) => { while (s.action === 'attack' && s.t < ticks(s.weapon.moves[s.move!].windup) + ticks(s.weapon.moves[s.move!].hits.at(-1)!.to + s.weapon.moves[s.move!].chain)) go(s); };

test('enchaînement : dégainée, puissante, vraie entaille (deux frappes)', () => {
  const s = createSlayer(GREATSWORD, 0, 0);
  assert.equal(swing(s, { left: true }).move, 'draw');
  assert.ok(s.drawn);
  recover(s);
  assert.equal(swing(s, { left: true }).move, 'strong');
  recover(s);
  const last = swing(s, { left: true });
  assert.equal(last.move, 'true');
  assert.equal(last.damage.length, 2);
  assert.ok(last.damage[1] > last.damage[0]);
});

test('charge : trois niveaux, puis le coup part seul en retombant au niveau 2', () => {
  const damage = [0, 460, 1010, 1610].map((hold) => { const s = createSlayer(GREATSWORD, 0, 0); return swing(s, { left: true }, hold).damage[0]; });
  assert.deepEqual(damage, CHARGE.power.map((p) => dealt(MOVES.draw.damage * p)));
  const s = createSlayer(GREATSWORD, 0, 0);
  go(s, { left: true, leftHeld: true });
  go(s, { leftHeld: true }, MOVES.draw.windup + CHARGE.max + 50);
  assert.equal(slayerPhase(s), 'strike');
  assert.equal(chargeLevel(s), 2);
});

test('charger rapporte plus par seconde que frapper sans charger', () => {
  const rate = (id: string, level: number) => (MOVES[id].damage * CHARGE.power[level]) / (MOVES[id].windup + CHARGE.at[level] + MOVES[id].hits.at(-1)!.to + MOVES[id].chain);
  for (const id of ['chop', 'strong', 'true'] as const) for (const level of [1, 2, 3]) assert.ok(rate(id, level) > rate(id, level - 1), `${id} niveau ${level}`);
});

test('charge d’épaule : encaisse la moitié sans broncher et avance l’enchaînement', () => {
  const s = createSlayer(GREATSWORD, 0, 0);
  go(s, { left: true, leftHeld: true });
  go(s, { leftHeld: true }, MOVES.draw.windup + 300);
  assert.equal(slayerPhase(s), 'charge');
  go(s, { right: true });
  assert.equal(s.move, 'tackle');
  assert.deepEqual(hurtSlayer(s, 40, 0), { outcome: 'armor', lost: 20 });
  assert.equal(s.hp, SLAYER.hp - 20);
  assert.equal(s.move, 'tackle');
  recover(s);
  assert.equal(swing(s, { left: true }).move, 'strong');
});

test('engagé : ni roulade pendant la préparation ou la charge, et un coup reçu casse la charge', () => {
  const s = createSlayer(GREATSWORD, 0, 0);
  go(s, { left: true, leftHeld: true });
  go(s, { leftHeld: true }, MOVES.draw.windup + 100);
  go(s, { roll: true, leftHeld: true });
  assert.equal(s.action, 'attack');
  assert.equal(hurtSlayer(s, 40, 0).outcome, 'hurt');
  assert.equal(s.charge, 0);
  assert.ok(slayerInvincible(s));
});

test('roulade après la frappe : dès le moment d’enchaîner, avec son invincibilité', () => {
  const s = createSlayer(GREATSWORD, 0, 0);
  swing(s, { left: true });
  recover(s);
  const x = s.x;
  go(s, { roll: true, mx: 1 });
  assert.equal(s.action, 'roll');
  let safe = 0;
  while (s.action === 'roll') { if (slayerInvincible(s)) safe++; go(s); }
  assert.ok(Math.abs(msOf(safe) - (DODGE.iframeTo - DODGE.iframeFrom)) < 20);
  assert.ok(Math.abs(s.x - x - DODGE.distance) < 0.2);
});

test('sprinter range l’arme ; arme sortie, on marche moins vite', () => {
  const s = createSlayer(GREATSWORD, 0, 0);
  s.drawn = true;
  go(s, { mx: 1 }, 1000);
  assert.ok(Math.abs(s.x - GREATSWORD.drawnSpeed) < 0.1);
  go(s, { mx: 1, sprint: true }, GREATSWORD.sheatheMs + 50);
  assert.equal(s.drawn, false);
  const x = s.x;
  go(s, { mx: 1, sprint: true }, 1000);
  assert.ok(Math.abs(s.x - x - SLAYER.sprint) < 0.1);
});

test('tant que la charge est tenue, la lame ne touche pas ; relâchée, elle touche une seule fois au bon niveau', () => {
  const s = createSlayer(GREATSWORD, 0, 0);
  go(s, { left: true, leftHeld: true });
  for (let i = 0; i < ticks(MOVES.draw.windup + 1100); i++) {
    go(s, { leftHeld: true });
    assert.equal(blade(s), null, `lame active au tick ${i}`);
  }
  const damage: number[] = [];
  for (let i = 0; i < 30; i++) {
    go(s);
    const b = blade(s);
    if (b) { damage.push(b.damage); s.struck.push(b.hit); }
  }
  assert.deepEqual(damage, [dealt(MOVES.draw.damage * CHARGE.power[2])]);
});

test('fiches d’armes cohérentes : enchaînements connus, frappes dans l’ordre, récupération plus longue que l’enchaînement', () => {
  for (const w of WEAPONS) {
    const known = (id: string) => assert.ok(w.moves[id], `${w.id} : ${id}`);
    for (const c of [w.drawn, w.sheathed, ...Object.values(w.next), ...(w.fury ? [w.fury.drawn, ...Object.values(w.fury.next)] : [])]) { known(c.left); known(c.right); }
    for (const d of [w.dodge, ...(w.fury ? [w.fury.dodge] : [])]) assert.ok(d.chain >= d.iframeTo, `${w.id} : attaquer tôt après une roulade ne doit pas lui ôter sa protection`);
    if (w.guard) { known(w.guard.poke); known(w.guard.counter); }
    for (const [id, m] of Object.entries(w.moves)) {
      if (id !== w.tackle?.move) assert.ok(w.next[id], `${w.id} : suite de ${id}`);
      assert.ok(m.recovery > m.chain, `${w.id} : ${id}`);
      m.hits.forEach((h, i) => assert.ok(h.to > h.from && h.from >= (m.hits[i - 1]?.to ?? 0), `${w.id} : frappes de ${id}`));
    }
  }
});

test('lames : la danse frappe six fois, une seule touche par frappe', () => {
  const s = createSlayer(TWINBLADES, 0, 0);
  s.drawn = true;
  assert.equal(swing(s, { left: true }).move, 'cut1');
  recover(s);
  const dance = swing(s, { right: true });
  assert.equal(dance.move, 'dance');
  assert.equal(dance.damage.length, 6);
});

test('lames : une roulade interrompt la préparation d’une entaille, pas celle de la danse', () => {
  const s = createSlayer(TWINBLADES, 0, 0);
  s.drawn = true;
  go(s, { left: true });
  go(s, { roll: true, mx: 1 });
  assert.equal(s.action, 'roll');
  const d = createSlayer(TWINBLADES, 0, 0);
  d.drawn = true;
  swing(d, { left: true });
  recover(d);
  go(d, { right: true });
  go(d, { roll: true, mx: 1 });
  assert.equal(d.move, 'dance');
});

const FURY = TWINBLADES.fury!;
const settle = (s: Slayer) => { while (s.action === 'attack') go(s); };
const blades = (more: Partial<Slayer> = {}) => Object.assign(createSlayer(TWINBLADES, 0, 0), { drawn: true }, more);
/** Touche avec chaque frappe du coup en cours, comme le fait la page. */
const land = (s: Slayer): number[] => { const dealt: number[] = []; const { move } = s; while (s.action === 'attack' && s.move === move && slayerPhase(s) !== 'recovery') { const b = blade(s); if (b) { s.struck.push(b.hit); feed(s); dealt.push(b.damage); } go(s); } return dealt; };

test('lames : rouler à travers une attaque la tranche au passage, une fois par roulade, et remplit la fureur', () => {
  const s = blades();
  assert.equal(grazeSlayer(s), false);
  go(s, { roll: true, mx: 1 }, 100);
  assert.equal(blade(s), null); // une roulade dans le vide ne tranche rien
  assert.equal(grazeSlayer(s), true);
  assert.equal(grazeSlayer(s), false);
  assert.equal(s.meter, FURY.graze);
  const cut = blade(s)!;
  assert.deepEqual([cut.shape.kind, cut.damage], ['circle', dealt(TWINBLADES.slice!.damage)]);
  s.struck.push(cut.hit);
  assert.equal(blade(s), null);
  while (s.action === 'roll') go(s);
  assert.deepEqual(swing(s, { left: true }).damage, [dealt(TWINBLADES.moves.cut1.damage)]); // plus d'Élan : les coups suivants sont ordinaires
  recover(s);
  while (s.action !== 'idle') go(s);
  go(s, { roll: true, mx: 1 }, 100);
  assert.equal(blade(s), null, 'la suivante repart de zéro');
});

test('lames : la fureur monte à chaque coup porté, tient un moment, puis retombe ; pleine, elle attend', () => {
  const s = blades();
  go(s, { left: true });
  land(s);
  assert.equal(s.meter, FURY.fill);
  go(s, {}, FURY.waitMs - 500);
  assert.equal(s.meter, FURY.fill);
  go(s, {}, 1000 + (1000 * FURY.fill) / FURY.fade);
  assert.equal(s.meter, 0);
  s.meter = 1;
  go(s, {}, 20_000);
  assert.equal(s.meter, 1);
});

test('lames : la furie se déclenche à la main, change les coups, vide l’endurance et s’arrête à sec', () => {
  const s = blades();
  go(s, { ultimate: true });
  assert.equal(s.action, 'idle', 'rien sans fureur pleine');
  Object.assign(s, { meter: 1, stamina: FURY.breath - 5, staminaWait: 1000, buffer: null });
  go(s, { ultimate: true });
  assert.equal(s.fury, false, 'à bout de souffle, elle ne part pas');
  Object.assign(s, { stamina: 100, buffer: null });
  go(s, { ultimate: true });
  assert.deepEqual([s.move, s.fury], [FURY.enter, true]);
  go(s, { ultimate: true });
  settle(s);
  assert.equal(s.fury, true, 'appuyer deux fois ne la gâche pas');
  assert.equal(swing(s, { left: true }).move, FURY.drawn.left);
  recover(s);
  assert.equal(swing(s, { left: true }).move, 'fang2');
  settle(s);
  const [before, was] = [s.stamina, s.meter];
  go(s, {}, 1000);
  assert.ok(Math.abs(before - s.stamina - FURY.drain) < 0.2 && s.meter < was);
  go(s, { sprint: true, mx: 1 }, 200);
  assert.ok(s.drawn && s.fury, 'courir ne range pas les lames');
  go(s, {}, FURY.ms);
  assert.deepEqual([s.fury, s.meter], [false, 0]);
  assert.equal(swing(s, { left: true }).move, 'cut1');
  Object.assign(s, { fury: true, meter: 1, stamina: 4 });
  go(s, {}, 1000);
  assert.deepEqual([s.fury, s.meter], [false, 0], 'plus de souffle, plus de furie');
});

test('lames : un allié voit la furie, et qu’elle est finie', () => {
  const ally = blades();
  for (const fury of [true, false]) {
    const pose = JSON.parse(JSON.stringify(pack(blades({ fury, meter: 1 }), 0, 0, false, 0)));
    assert.ok(validPose(pose));
    unpack(ally, pose);
    assert.equal(ally.fury, fury);
  }
});

test('lames : la même touche finit la furie par la Tempête ; traverser une attaque la prolonge et rend la roulade gratuite', () => {
  const s = blades({ fury: true, meter: 0.5 });
  go(s, { roll: true, mx: 1 }, 100);
  const [stamina, meter] = [s.stamina, s.meter];
  grazeSlayer(s);
  assert.ok(Math.abs(s.stamina - stamina - FURY.dodge.stamina) < 1e-9 && Math.abs(s.meter - meter - FURY.extend) < 1e-9);
  while (s.action === 'roll') go(s);
  go(s, { ultimate: true });
  assert.deepEqual([s.move, s.fury, s.meter], [FURY.finale, false, 0]);
  const storm = land(s).reduce((a, b) => a + b, 0);
  assert.equal(s.meter, 0, 'la Tempête ne remplit pas la fureur suivante');
  assert.ok(storm > 3 * TWINBLADES.moves.dance.damage * SLAYER.power, `${storm}`);
  const lost = blades({ fury: true, meter: 1, hp: 1 });
  hurtSlayer(lost, 50, 0);
  assert.equal(lost.fury, false);
});

const held = (ms: number) => { const s = createSlayer(LANCE, 0, 0); go(s, { rightHeld: true }, ms); return s; };
const FRONT = Math.PI; // poussé vers l'arrière : le coup vient de devant

test('lance : la garde bloque de face, use l’endurance, et cède quand elle est vide', () => {
  const s = held(600);
  assert.ok(guarding(s));
  assert.deepEqual(hurtSlayer(s, 35, FRONT), { outcome: 'guard', lost: 4 });
  assert.ok(Math.abs(s.stamina - (100 - 35 * 0.9)) < 0.01);
  assert.equal(s.action, 'guard');
  go(s, { rightHeld: true }, 500);
  assert.ok(s.stamina < 70, 'pas de repos derrière le bouclier');
  s.stamina = 5;
  assert.deepEqual(hurtSlayer(s, 40, FRONT), { outcome: 'broken', lost: 20 });
  assert.equal(s.action, 'hurt');
});

test('lance : la garde ne protège pas le dos', () => {
  assert.deepEqual(hurtSlayer(held(600), 35, 0), { outcome: 'hurt', lost: 35 });
});

test('lance : garde parfaite gratuite, qui ouvre une riposte ; marteler le bouton ne la donne pas', () => {
  const s = held(150);
  assert.deepEqual(hurtSlayer(s, 40, FRONT), { outcome: 'perfect', lost: 0 });
  assert.equal(s.stamina, 100);
  go(s, { left: true, rightHeld: true });
  assert.equal(s.move, 'counter');
  const spam = held(300);
  go(spam, {}, 50);
  go(spam, { rightHeld: true }, 150);
  assert.equal(hurtSlayer(spam, 40, FRONT).outcome, 'guard');
});

test('lance : la triple riposte, protégée de bout en bout, vaut bien plus que trois estocs', () => {
  const s = held(150);
  hurtSlayer(s, 40, FRONT);
  const chain: string[] = [];
  for (let i = 0; i < 90; i++) {
    go(s, { left: true });
    if (s.move !== chain.at(-1)) chain.push(s.move!);
    if (s.move === 'counter2' && slayerPhase(s) === 'windup') assert.ok(guarding(s));
  }
  assert.deepEqual(chain.slice(0, 3), ['counter', 'counter2', 'counter3']);
  const worth = (...ids: string[]) => ids.reduce((sum, id) => sum + LANCE.moves[id].hits.reduce((n, h) => n + h.power, 0) * LANCE.moves[id].damage, 0);
  assert.ok(worth('counter', 'counter2', 'counter3') > 2.5 * worth('thrust1', 'thrust2', 'thrust3'));
});

test('lance : un coup simplement bloqué se rend aussi, une fois, et pas longtemps', () => {
  const s = held(600);
  hurtSlayer(s, 20, FRONT);
  go(s, { left: true, rightHeld: true });
  assert.equal(s.move, 'reply');
  assert.equal(s.reply, 0);
  while (s.action === 'attack') go(s, { rightHeld: true });
  go(s, { left: true, rightHeld: true });
  assert.equal(s.move, 'poke');
  const late = held(600);
  hurtSlayer(late, 20, FRONT);
  go(late, { rightHeld: true }, LANCE.guard!.replyMs + 50);
  go(late, { left: true, rightHeld: true });
  assert.equal(late.move, 'poke');
});

test('lance : la garde se lève au milieu d’un estoc qui n’est pas parti, et peut être parfaite', () => {
  const s = createSlayer(LANCE, 0, 0);
  s.drawn = true;
  go(s, { left: true }, 100);
  assert.equal(slayerPhase(s), 'windup');
  go(s, { rightHeld: true }, 100);
  assert.equal(hurtSlayer(s, 40, FRONT).outcome, 'perfect');
});

test('lance : seuls les coups bloqués remplissent la jauge, une garde parfaite davantage ; pleine, il traverse', () => {
  const s = held(600);
  hurtSlayer(s, 20, FRONT);
  assert.ok(Math.abs(s.meter - LANCE.ultimate!.block!) < 1e-9);
  const sharp = held(150);
  hurtSlayer(sharp, 20, FRONT);
  assert.ok(Math.abs(sharp.meter - LANCE.ultimate!.perfect!) < 1e-9 && sharp.meter > s.meter);
  sharp.meter = 0.95;
  go(sharp, { ultimate: true, rightHeld: true });
  assert.notEqual(sharp.move, 'drive');
  sharp.meter = 1;
  const x = sharp.x;
  go(sharp, { ultimate: true, rightHeld: true }, 1600);
  assert.equal(sharp.move, 'drive');
  assert.equal(sharp.meter, 0);
  assert.ok(sharp.x - x > 10, 'elle passe de l’autre côté');
});

test('lance : l’estoc en garde reste protégé, l’estoc simple non ; puis il revient en garde', () => {
  const s = held(600);
  go(s, { left: true, rightHeld: true });
  assert.equal(s.move, 'poke');
  assert.equal(hurtSlayer(s, 20, FRONT).outcome, 'guard');
  assert.equal(s.move, 'poke');
  while (s.action === 'attack') go(s, { rightHeld: true });
  assert.equal(s.action, 'guard');
  const open = createSlayer(LANCE, 0, 0);
  open.drawn = true;
  go(open, { left: true });
  assert.equal(hurtSlayer(open, 20, FRONT).outcome, 'hurt');
});

test('lance : lever la garde tourne aussitôt vers la visée, même en sortant d’un coup', () => {
  const s = createSlayer(LANCE, 0, 0);
  s.drawn = true;
  swing(s, { left: true, aim: Math.PI });
  recover(s);
  go(s, { rightHeld: true, aim: 0 }, 150);
  assert.equal(s.action, 'guard');
  assert.equal(hurtSlayer(s, 25, FRONT).outcome, 'perfect');
});

test('aide aux combos : ce qu’elle annonce est exactement ce que le clic déclenche', () => {
  for (const weapon of WEAPONS) {
    // Des appuis au hasard (mais toujours les mêmes) font passer le chasseur par tous ses états.
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const s = createSlayer(weapon, 0, 0);
    const seen = new Set<string>();
    let held = false;
    for (let i = 0; i < 20_000; i++) {
      if (random() < 0.03) held = !held;
      const turning = (s.stamina === 0 && s.staminaWait === 0) || s.riposte === 1 || s.reply === 1 || (weapon.fury && s.meter >= 1 && s.stamina < weapon.fury.breath && s.stamina > weapon.fury.breath - 1) || (weapon.trace && s.trace > 0.995 && s.trace < 1); // change pendant ce tick, juste avant que l'appui soit lu
      if (!turning) for (const press of ['left', 'right', 'burst', 'ultimate', 'mark'] as const) {
        const told = options(s)[press];
        const copy = structuredClone({ ...s, weapon: null, buffer: null }) as unknown as Slayer;
        copy.weapon = weapon;
        const { action, move, struck } = copy;
        const guard = press === 'right' && weapon.guard;
        stepSlayer(copy, { ...noInput(), [press]: true, leftHeld: copy.charge > 0, rightHeld: guard ? true : copy.action === 'guard' });
        const started = told?.ready && copy.action === 'reload' ? true : guard ? action !== 'guard' && copy.action === 'guard' : copy.struck !== struck; // chaque coup repart d'une liste neuve
        assert.equal(started, told?.ready ?? false, `${weapon.id} ${action} ${move} ${press}`);
        if (told?.ready && told.move && dry(s, told.move)) { assert.equal(copy.action, 'reload'); continue; } // carquois vide : ce clic recharge
        if (told?.ready) { if (told.move) assert.equal(copy.move, told.move); seen.add(told.move ?? 'garde'); }
      }
      const roll = random() < 0.01;
      stepSlayer(s, { ...noInput(), cast: random() < 0.01 ? SLOTS[Math.floor(random() * 3)] : null, roll, left: random() < 0.04, right: random() < 0.04, burst: random() < 0.02, ultimate: random() < 0.02, leftHeld: held, rightHeld: weapon.guard ? held && random() < 0.98 : false, mx: roll ? 1 : 0, sprint: random() < 0.3 });
      if (random() < 0.01 && !s.fury && (weapon.ultimate || weapon.fury)) s.meter = 1;
      if (random() < 0.002) s.riposte = weapon.guard ? 60 : 0;
      if (random() < 0.002) s.reply = weapon.guard ? 42 : 0;
    }
    for (const id of Object.keys(weapon.moves)) assert.ok(seen.has(id), `${weapon.id} : ${id} jamais annoncé`);
  }
});

test('lance : les gardes parfaites s’enchaînent sans aucun malus', () => {
  const s = createSlayer(LANCE, 0, 0);
  const { stamina } = s;
  for (let i = 0; i < 12; i++) { // relever l’écu aussitôt après suffit
    go(s, { rightHeld: true }, 100);
    assert.deepEqual(hurtSlayer(s, 40, FRONT), { outcome: 'perfect', lost: 0 }, `garde ${i + 1}`);
    assert.ok(s.riposte > 0);
    go(s, {}, 40);
  }
  assert.equal(s.stamina, stamina);
  go(s, {}, 500);
  go(s, { rightHeld: true }, 100); // levée pour rien, puis relevée aussitôt : marteler ne suffit toujours pas
  go(s, {}, 40);
  go(s, { rightHeld: true }, 100);
  assert.equal(hurtSlayer(s, 20, FRONT).outcome, 'guard');
});

test('Rupture : chaque arme en a une, qui part après n’importe quel coup, jamais pendant', () => {
  for (const weapon of WEAPONS) {
    assert.ok(weapon.moves[weapon.burst].bursts, weapon.id);
    assert.ok(Object.values(weapon.moves).every((m) => !m.arrows || Boolean(m.arrows.bursts) === Boolean(m.bursts)), weapon.id);
    const s = createSlayer(weapon, 0, 0);
    go(s, { left: true });
    const first = s.move;
    go(s, { burst: true });
    assert.equal(s.move, first);
    for (let i = 0; i < 200 && s.move === first; i++) go(s, { burst: i % 6 === 0 });
    assert.equal(s.move, weapon.burst, weapon.id);
  }
});

/** Il charge pendant `hold` ms, lâche, puis `wait` ms passent avant que le monstre (en face) le touche. */
function meet(hold: number, wait: number, { away = Math.PI, solid = true, won = 0 } = {}) {
  const s = createSlayer(GREATSWORD, 0, 0);
  go(s, { left: true, leftHeld: true });
  go(s, { leftHeld: true }, MOVES.draw.windup + hold);
  go(s, {}, wait);
  return { s, ...hurtSlayer(s, 40, away, 0, solid, won) };
}

test('épée : un coup sec ne vaut presque rien, l’essentiel est dans la charge', () => {
  const rate = (id: string, level: number) => (SLAYER.power * MOVES[id].damage * MOVES[id].hits.reduce((a, x) => a + x.power, 0) * (MOVES[id].charges ? CHARGE.power[level] : 1)) / ((MOVES[id].windup + (MOVES[id].charges ? CHARGE.at[level] : 0) + MOVES[id].hits.at(-1)!.to + MOVES[id].chain) / 1000);
  for (const id of ['draw', 'chop', 'strong', 'true', 'sweep', 'rise']) assert.ok(rate(id, 0) < 30, `${id} : ${rate(id, 0)} dégâts/s sans charger`);
  for (const id of ['draw', 'chop', 'strong', 'true']) assert.ok(rate(id, 3) > 3.5 * rate(id, 0), id);
});

/** Il appuie `rate` fois par seconde jusqu'à la fin du duel. Rend le duel fini et sa durée (ms). */
function wrestle(s: Slayer, rate: number) {
  let t = 0;
  for (; s.action === 'duel'; t++) go(s, { left: Math.floor((t * rate) / 60) !== Math.floor(((t - 1) * rate) / 60) });
  return { ...s.settled!, ms: (t * 1000) / 60 };
}

test('duel de force : une charge lâchée dans l’attaque le commence, sans dégât ; rien ne le touche tant qu’il dure', () => {
  const { s, outcome, lost } = meet(500, 100);
  assert.deepEqual([outcome, lost, s.hp, s.action, slayerInvincible(s)], ['clash', 0, SLAYER.hp, 'duel', true]);
});

test('duel de force : il faut appuyer vite ; plus la charge était forte, plus il part avec de l’avance', () => {
  for (const [rate, won] of [[0, false], [3, false], [6, true], [9, true]] as const) assert.equal(wrestle(meet(500, 100).s, rate).won, won, `${rate} appuis par seconde`);
  assert.ok(wrestle(meet(1300, 100).s, 6).ms < wrestle(meet(500, 100).s, 6).ms);
  assert.ok(wrestle(meet(500, 100).s, 6).ms > 1500, 'on a le temps de le voir');
  assert.ok(wrestle(meet(500, 100).s, 60).ms > 350, 'un clic automatique ne gagne pas d’un coup');
});

test('duel de force : le monstre pousse plus fort à chaque duel perdu, sans devenir imbattable', () => {
  const after = (won: number, rate: number) => { const { s } = meet(500, 100, { won }); return wrestle(s, rate).won; };
  assert.deepEqual([after(0, 5.2), after(3, 5.2), after(20, 7)], [true, false, true]);
});

test('duel de force gagné : sa lame achève son coup, la suite est déjà chargée et la jauge monte', () => {
  const { s } = meet(500, 100);
  assert.deepEqual([wrestle(s, 8).won, s.action, slayerPhase(s), chargeLevel(s)], [true, 'attack', 'strike', 1]);
  assert.equal(s.meter, GREATSWORD.ultimate!.clash);
  while (slayerPhase(s) === 'strike') go(s);
  go(s, { left: true }); // bien avant la fin du coup
  assert.equal(s.move, 'strong');
  assert.equal(chargeLevel(s), 2);
});

test('duel de force perdu : il prend tout le coup et se retrouve par terre', () => {
  const { s } = meet(500, 100);
  const { won, lost } = wrestle(s, 0);
  assert.deepEqual([won, lost, s.hp, s.action], [false, 40, SLAYER.hp - 40, 'felled']);
  const weak = meet(500, 100).s;
  weak.hp = 10;
  wrestle(weak, 0);
  assert.equal(weak.action, 'dead');
});

test('duel de force : ni sans charge, ni trop tôt, ni trop tard, ni dans le dos, ni contre un souffle', () => {
  assert.equal(meet(500, 0).outcome, 'hurt'); // il tient encore sa charge
  assert.equal(meet(500, GREATSWORD.clash!.ms + 60).outcome, 'hurt');
  assert.equal(meet(100, 100).outcome, 'hurt');
  assert.equal(meet(500, 100, { away: 0 }).outcome, 'hurt');
  assert.equal(meet(500, 100, { solid: false }).outcome, 'hurt');
});

test('charge d’épaule : le coup suivant garde la moitié de la charge, et rien si on attend', () => {
  const push = (pause: number) => {
    const s = createSlayer(GREATSWORD, 0, 0);
    go(s, { left: true, leftHeld: true });
    go(s, { leftHeld: true }, MOVES.draw.windup + 900);
    go(s, { right: true });
    recover(s);
    go(s, {}, pause);
    go(s, { left: true });
    return chargeLevel(s);
  };
  assert.deepEqual([push(0), push(700)], [1, 0]);
});

test('coup ultime : les charges remplissent la jauge, qu’il vide ; un coup sec ne donne rien', () => {
  const s = createSlayer(GREATSWORD, 0, 0);
  const hit = (hold: number, early = false) => { go(s, { left: true, leftHeld: hold > 0 }); while (slayerPhase(s) !== 'strike') go(s, { leftHeld: s.charge < ticks(hold) }); while (!blade(s)) go(s); feed(s, early); while (s.action === 'attack') go(s); };
  hit(0, true);
  assert.equal(s.meter, 0);
  go(s, { ultimate: true });
  assert.notEqual(s.move, 'cross'); // pas encore pleine
  let n = 0;
  while (s.meter < 1) { const before = s.meter; hit(1300); assert.ok(s.meter > before); n++; }
  assert.ok(n >= 4 && n <= 6, `${n} charges pleines`);
  go(s, { ultimate: true });
  assert.equal(s.move, 'cross');
  assert.equal(s.meter, 0);
});
