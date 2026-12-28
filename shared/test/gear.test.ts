import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA, type Boss, beginAttack, bodyRadius, createBoss, helpless, hurtBoss, moveBoss } from '../src/boss.ts';
import { BOSSES, HUNTED } from '../src/content/bosses.ts';
import { CAPTURE, SMOKE, TOOLS, TRAP, TRAPS, TRAP_KINDS, toolCount } from '../src/content/traps.ts';
import { WEAPONS } from '../src/content/weapons.ts';
import { holdMs, setTrap, smokeSpot, throwSmoke, tickGear, trapped, weakened } from '../src/gear.ts';
import { gemOf } from '../src/content/materials.ts';
import { haul } from '../src/loot.ts';
import { ticks } from '../src/math.ts';
import { pack, unpack, validPose } from '../src/protocol.ts';
import { gauge } from '../src/stagger.ts';
import { type Slayer, type SlayerInput, canUse, createSlayer, hurtSlayer, lays, lobs, noInput, stepSlayer } from '../src/slayer.ts';

const STEP = 1000 / 60;
const go = (s: Slayer, input: Partial<SlayerInput> = {}, ms = STEP) => { for (let i = 0; i < ticks(ms); i++) stepSlayer(s, { ...noInput(), ...input }); };
const foe = (id = 'vouivre'): Boss => Object.assign(createBoss(BOSSES[id], 7), { x: 0, y: 0 });
/** Rend vrai s'il est capturé pendant ce temps. */
const run = (b: Boss, ms: number): boolean => { for (let i = 0; i < ticks(ms); i++) { moveBoss(b, [], STEP, false); if (tickGear(b, STEP)) return true; } return false; };

test('poser un piège : arme rangée, une seule pose, dépensé seulement une fois au sol', () => {
  for (const kind of TRAP_KINDS) for (const weapon of Object.values(WEAPONS)) {
    const s = createSlayer(weapon, 0, 0);
    s.drawn = true;
    go(s, { tool: kind });
    assert.equal(s.action, 'sheathe');
    let laid = 0;
    for (let i = 0; i < ticks(weapon.sheatheMs + TRAPS[kind].ms) + 2; i++) { go(s); if (lays(s)) { laid++; assert.equal(lays(s), kind); } }
    assert.equal(laid, 1, `${weapon.id} ${kind}`);
    assert.equal(s.gear[kind], toolCount(kind) - 1);
    assert.equal(s.action, 'idle');
    assert.ok(!canUse(s, kind), 'il n’en a plus');
  }
});

test('interrompu avant la pose, on garde le piège ; une roulade s’en échappe', () => {
  const s = createSlayer(WEAPONS.epee, 0, 0);
  go(s, { tool: 'fosse' });
  go(s, {}, 1000);
  hurtSlayer(s, 5, 0);
  go(s, {}, 1000);
  assert.equal(s.gear.fosse, 1);
  assert.equal(s.tool, null);
  go(s, { tool: 'fosse' });
  go(s, {}, 500);
  go(s, { roll: true });
  assert.equal(s.action, 'roll');
  assert.equal(s.gear.fosse, 1);
});

test('la fumigène part une fois, et il en a trois', () => {
  const s = createSlayer(WEAPONS.arc, 0, 0);
  let thrown = 0;
  for (let n = 0; n < 4; n++) { go(s, { tool: 'fumi' }); for (let i = 0; i < ticks(SMOKE.ms) + 2; i++) { if (lobs(s)) thrown++; go(s); } }
  assert.equal(thrown, SMOKE.count);
});

test('les gestes passent d’une page à l’autre', () => {
  for (const tool of TOOLS) {
    const s = createSlayer(WEAPONS.lance, 0, 0);
    go(s, { tool });
    const p = pack(s, 0, 0, false, 0);
    assert.ok(validPose(p));
    const seen = createSlayer(WEAPONS.lance, 0, 0);
    unpack(seen, p);
    assert.equal(seen.action, tool === 'fumi' ? 'throw' : 'trap');
  }
});

test('un piège s’arme, prend chaque monstre une fois, coupe son attaque, puis le lâche', () => {
  for (const id of HUNTED) for (const kind of TRAP_KINDS) {
    const b = foe(id);
    beginAttack(b, b.sheet.attacks.find((a) => !a.flight && !a.leap)!.id);
    setTrap(b, kind, 0, 0);
    run(b, TRAP.armMs - 50);
    assert.ok(!trapped(b), 'pas encore armé');
    run(b, 100);
    assert.ok(trapped(b) && helpless(b) && !b.attack && !b.traps.length, `${id} ${kind}`);
    run(b, TRAPS[kind].holdMs - 200);
    assert.ok(trapped(b));
    run(b, 300);
    assert.ok(!trapped(b));
  }
});

test('le bord ne suffit pas, le vol passe au-dessus, et un piège reste dans l’arène', () => {
  const b = foe();
  setTrap(b, 'foudre', TRAPS.foudre.r + bodyRadius(b), 0);
  run(b, 1000);
  assert.ok(!trapped(b));
  setTrap(b, 'fosse', 500, 0);
  assert.ok(b.traps.at(-1)!.x < ARENA);
  const high = foe();
  const fly = high.sheet.attacks.find((a) => a.flight)!;
  beginAttack(high, fly.id);
  high.time = (fly.flight!.from + fly.flight!.to) / 2;
  setTrap(high, 'fosse', 0, 0);
  for (let i = 0; i < 60; i++) tickGear(high, STEP);
  assert.ok(!trapped(high));
  high.attack = null;
  tickGear(high, STEP);
  assert.ok(trapped(high), 'il se pose dessus');
});

test('il s’habitue : chaque piège du même genre tient moins, jusqu’à un minimum', () => {
  const b = foe();
  assert.equal(holdMs(b, 'fosse'), TRAPS.fosse.holdMs);
  b.caughtBy.fosse = 1;
  assert.equal(holdMs(b, 'fosse'), Math.round(TRAPS.fosse.holdMs * TRAP.wear));
  assert.equal(holdMs(b, 'foudre'), TRAPS.foudre.holdMs);
  b.caughtBy.fosse = 20;
  assert.equal(holdMs(b, 'fosse'), Math.round(TRAPS.fosse.holdMs * TRAP.least));
});

test('l’électricité entame son équilibre ; pris au piège, il ne s’écroule pas', () => {
  const b = foe();
  setTrap(b, 'foudre', 0, 0);
  run(b, 600);
  assert.ok(Math.abs(gauge(b.stagger, b.rules) - TRAPS.foudre.daze) < 0.01);
  b.stagger.buildup = 1e6;
  hurtBoss(b, 10, 0, { part: 'tête', back: false });
  assert.ok(trapped(b), 'le piège le tient encore');
  run(b, TRAPS.foudre.holdMs);
  hurtBoss(b, 10, 0, { part: 'tête', back: false });
  assert.ok(b.stagger.left > 0, 'l’étourdissement attendait');
});

test('capture : affaibli, piégé et enfumé, dans n’importe quel ordre ; il manque une condition, rien', () => {
  const setup = (weak: boolean, trap: boolean, smoke: boolean) => {
    const b = foe();
    if (weak) b.hp = Math.floor(CAPTURE.below * b.full);
    if (trap) setTrap(b, 'fosse', 0, 0);
    if (smoke) throwSmoke(b, 3, 0);
    return b;
  };
  for (const [weak, trap, smoke] of [[false, true, true], [true, false, true], [true, true, false]]) assert.ok(!run(setup(weak, trap, smoke), 9000), String([weak, trap, smoke]));
  const b = setup(true, true, true); // la fumée d'abord : elle tombe avant que le piège s'arme
  assert.ok(weakened(b) && run(b, 1000) && b.caught && b.hp > 0);
  const late = setup(true, true, false);
  run(late, 1000);
  throwSmoke(late, 3, 0);
  assert.ok(run(late, SMOKE.flyMs + 50), 'la fumée ensuite');
  const worn = setup(false, true, true);
  run(worn, 1000);
  worn.hp = 100;
  assert.ok(run(worn, 50), 'affaibli pendant qu’il est tenu');
});

test('la fumigène tombe contre lui s’il est sur le chemin, au bout de sa course sinon', () => {
  const b = foe();
  const near = smokeSpot(b, -bodyRadius(b) - 4, 0, 0);
  assert.ok(Math.abs(near.x + bodyRadius(b)) < 0.01);
  const far = smokeSpot(b, -20, 0, Math.PI);
  assert.ok(Math.abs(far.x + 20 + SMOKE.range) < 0.01);
});

test('capturé : un tirage de plus qu’au couteau, et la gemme due est donnée une fois', () => {
  const got = haul(BOSSES.vouivre, Array(CAPTURE.cuts).fill(0.5), true);
  assert.equal(got.length, CAPTURE.cuts);
  assert.equal(got.filter((id) => id === gemOf('vouivre')).length, 1);
});
