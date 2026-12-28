// Un robot combat dans la maquette 3D : il esquive ou garde, puis place le meilleur enchaînement qui tient avant le danger
// suivant.   node tools/duel.mjs [monstre] [epee|lames|lance|arc] [secondes simulées] [tête|ailes|queue : partie à casser d'abord, ou -] [sorts] [potions] [calme : sans la rage] [sans-plaie] [sans-rupture] [sans-recul]
// Deux joueurs types : « anticipe » frappe dès que le coup du monstre est passé, « réaction » attend l'ouverture puis 250 ms.
// À l'arc, « réaction » tire dès que l'attaque est reconnue (250 ms) : il est loin.
// Sans « sorts » il porte l'armure de cuir du départ, avec, les trois pièces de Vouivre.
// Plusieurs monstres d'un coup, une ligne chacun : node tools/duel.mjs tous|rang2|monstre,monstre… [arme] [secondes] ; `rang` : avec l'arme et l'armure du
// rang d'avant (la référence de `LENGTH`, dans content/bosses.ts). `tous` et `rang2` le font toujours.
// `joueur` : il esquive toujours, mais ne profite que d'une ouverture sur trois : à peu près le débit supposé d'un joueur normal.
// `duels` (grande épée) : quand il a le temps, il lâche une charge dans l'attaque au lieu de rouler (duel de force). `sans-ultime` : jamais de coup ultime.
// Il connaît les temps des attaques : c'est un très bon joueur, donc une borne haute.
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { BOSSES, HUNTED } from '../shared/src/content/bosses.ts';
import { BOW } from '../shared/src/content/bow.ts';
import { GREATSWORD } from '../shared/src/content/greatsword.ts';
import { LANCE } from '../shared/src/content/lance.ts';
import { TWINBLADES } from '../shared/src/content/twinblades.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const asked = process.argv[2] ?? 'vouivre';
const group = asked === 'tous' ? HUNTED : /^rang\d$/.test(asked) ? HUNTED.filter((id) => BOSSES[id].rank === Number(asked[4])) : asked.split(',');
const many = group.length > 1;
const geared = process.argv.includes('rang') || asked === 'tous' || asked.startsWith('rang');
const GEAR = ['cuir', 'behemoth', 'vouivre', 'long'];
const weapon = [GREATSWORD, TWINBLADES, LANCE, BOW].find((w) => w.id === (process.argv[3] ?? 'epee'));
const seconds = Number(process.argv[4] ?? 300);
// Ce que le robot sait des attaques, lu dans la fiche.
const loreOf = (foe) => { const sheet = BOSSES[foe]; return {
  first: Math.min(...sheet.attacks.flatMap((a) => (a.active.length ? [a.active[0][0]] : []))), // premier impact le plus rapide de ce monstre
  spin: Object.fromEntries(sheet.attacks.filter((a) => a.spin).map((a) => [a.id, a.spin])), // la queue fait le tour : elle n'arrive pas partout en même temps
  rush: Object.fromEntries(sheet.attacks.filter((a) => a.rush && a.active[0][0] < a.rush.from + 60).map((a) => [a.id, a.rush.from])),
  long: sheet.attacks.filter((a) => a.rush?.max > 10).map((a) => a.id),
  direct: Object.fromEntries(sheet.attacks.filter((a) => a.shoots && a.active.length).map((a) => [a.id, a.active])), // il frappe lui-même, en plus de ce qu'il lance
  falls: sheet.attacks.filter((a) => a.shoots?.volleys.some((v) => v.kind === 'drop')).map((a) => a.id),
  mouth: Math.max(0, ...sheet.attacks.map((a) => (a.shoots?.muzzle ?? 0) * sheet.size)), // la gueule, en mètres devant le centre
  nose: { vouivre: 10, behemoth: 14 }[foe] ?? 3.6 * sheet.size, // l'avant de ce qui blesse quand il fonce
}; };
const target = (process.argv[5] ?? '-').replace('-', '');
const spells = process.argv[6] === 'sorts'; // il rugit dès qu'il en a le temps, et met ses Écailles quand il n'évitera pas
const potions = process.argv.includes('potions'); // blessé (moins de 65 PV) et tranquille, il boit la petite
const calm = process.argv.includes('calme');
const whole = process.argv.includes('sans-plaie');
const human = process.argv.includes('joueur');
const plain = process.argv.includes('sans-rupture'); // il ne fait jamais éclater les plaies
const duels = process.argv.includes('duels');
const modest = process.argv.includes('sans-ultime');
const coat = process.argv.find((x) => x.startsWith('enduit='))?.slice(7) ?? 'perforant'; // à l'arc
const meek = process.argv.includes('sans-recul'); // une garde parfaite ne repousse pas (comme avant)
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false, hmr: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const jobs = group.flatMap((foe) => (many ? ['anticipe', 'réaction'] : ['anticipe', 'anticipe', 'réaction', 'réaction']).map((style) => ({ foe, style })));
  const done = [];
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
    page.on('pageerror', (e) => console.log('ERREUR', e.message));
    await page.goto(`${server.resolvedUrls.local[0]}?bourg=non`, { timeout: 120_000 });
    await page.waitForFunction(() => window.maquette3d, null, { timeout: 40_000 });
    while (jobs.length) {
    const { foe, style } = jobs.shift();
    await page.evaluate((foe) => window.maquette3d.summon(foe), foe);
    const set = geared ? GEAR[BOSSES[foe].rank - 1] : null;
    const gear = set && { weapon: set === 'cuir' ? weapon.id : `${weapon.id}_${set}`, worn: Object.fromEntries(['casque', 'plastron', 'bottes'].map((s) => [s, `${set}_${s}`])) };
    done.push({ foe, ...await page.evaluate(({ human, gear, foe, lore, seconds, style, w, target, spells, potions, calm, whole, plain, meek, duels, modest, coat }) => {
      const m = window.maquette3d;
      const T = 1000 / 60;
      const FIRST = lore.first;
      const NEAR = { epee: 2.5, lames: 1.7, lance: 3.4, arc: 0 }[w.id];
      const at = w.charge?.at ?? [0];
      const power = w.charge?.power ?? [1];
      const lastTo = (id) => w.moves[id].hits.at(-1).to;
      const cost = (id, l) => w.moves[id].windup + at[l] + 34 + lastTo(id) + w.moves[id].chain;
      const sides = w.guard ? ['left'] : ['left', 'right'];
      // Une salve perd ses flèches de côté quand il est loin ; un trait perforant touche environ trois fois dans la longueur.
      const volume = (id) => { const { arrows } = w.moves[id]; return !arrows ? 1 : id === 'volley' ? 1 : arrows.count * (arrows.pierce > 1 ? 3 : 1); };
      const known = new Map();
      /** Meilleur enchaînement dans ce temps, après ce coup (ou depuis l'arrêt). */
      const plan = (budget, from, hot = false) => {
        const key = `${hot}${from}:${Math.floor(budget / 25)}`;
        if (known.has(key)) return known.get(key);
        let top = { damage: 0, seq: [] };
        for (const side of sides) {
          const id = (hot ? w.fury.next[from] ?? w.fury.drawn : from === 'sorti' ? w.drawn : from === 'rangé' ? w.sheathed : w.next[from])[side];
          for (const level of w.moves[id].charges ? at.keys() : [0]) {
            const left = Math.floor(budget / 25) * 25 - cost(id, level);
            if (left < 0) continue;
            const rest = plan(left, id, hot);
            const damage = rest.damage + w.moves[id].hits.reduce((a, x) => a + w.moves[id].damage * x.power * power[level] * volume(id), 0);
            if (damage > top.damage) top = { damage, seq: [{ side, level }, ...rest.seq] };
          }
        }
        known.set(key, top);
        return top;
      };
      m.stop();
      m.pick(gear?.weapon ?? w.id);
      m.choose(foe);
      if (gear) m.equip(gear.worn);
      if (calm) delete m.sim.sheet.rage;
      if (whole) delete m.sim.sheet.wound;
      if (meek) for (const a of m.sim.sheet.attacks) a.steady = true;
      const BURST = w.moves[w.burst].windup + lastTo(w.burst) + 60;
      const TOP = w.id === 'arc' ? 1400 : w.ultimate && w.moves[w.ultimate.move].windup + lastTo(w.ultimate.move) + 60; // à l'arc, une roulade interrompt la baliste sans perdre la jauge
      const STORM = w.fury && w.moves[w.fury.finale].windup + lastTo(w.fury.finale) + 60;
      const quivers = {}; // carquois chargés, par enduit
      let loading = false;
      const shares = {}; // dégâts par niveau de charge, Rupture et coup ultime à part
      let clashing = -1; // il charge pour un duel de force
      let reeling = 0;
      let [stoned, petrified] = [0, 0];
      const moods = { rages: 0, calm: 0, rage: 0, tired: 0 };
      let was = false;
      let swept = { id: null, time: 0, facing: 0 };
      let bold = true; // il ose frapper pendant cette attaque-ci
      let turn = -1;
      if (spells) m.equip({ casque: 'vouivre_casque', plastron: 'vouivre_plastron', bottes: 'vouivre_bottes' });
      const full = m.state().hp;
      let t = 0;
      let taken = 0;
      let last = m.hero.h.hp;
      let goal = 0; // niveau de charge visé
      const levels = [0, 0, 0, 0];
      const moves = {};
      const seen = {};
      let prev;
      const broke = {};
      const hurts = {}; // attaque -> instants où il a été touché
      const casts = {};
      const sores = []; // plaies ouvertes : où, quand, dégâts reçus dedans
      for (; t < seconds * 1000 && !m.state().over; t += T) {
        const s = m.state();
        const h = m.hero.h;
        for (const id of s.shown) broke[id] ??= Math.round(t / 1000);
        if (h.hp < last) { taken += last - h.hp; const by = `${s.attack ?? prev ?? 'projectile'}${s.shots.length ? ' (tirs en l’air)' : ''}`; (hurts[by] ??= []).push(Math.round(s.attack ? s.time : -1)); }
        last = h.hp;
        if (s.attack && s.attack !== prev) seen[s.attack] = (seen[s.attack] ?? 0) + 1;
        prev = s.attack;
        const after = (s.attack ? s.total - s.time + s.pause : Math.max(0, s.cooldown)) + FIRST;
        const pos = m.hero.pos;
        // Dans combien de ms ce projectile est-il sur lui, s'il ne bouge pas ?
        const arrival = (x) => {
          if (x.kind === 'pool') return Infinity; // une nappe ne s'esquive pas : on en sort
          if (x.kind === 'bolt') return Math.hypot(pos.x - x.tx, pos.z - x.ty) < 2.8 ? 1000 - x.age : Infinity;
          if (x.kind === 'drop') return Math.hypot(pos.x - x.tx, pos.z - x.ty) < 2.8 ? 1300 - x.age : Infinity;
          if (x.planted) return Infinity; // un bloc de pierre : il gêne, c'est tout
          const [dx, dz] = [pos.x - x.now.x, pos.z - x.now.y];
          const far = x.kind === 'block' ? Math.hypot(x.tx - x.x, x.ty - x.y) : 1; // un bloc connaît son point de chute, une boule sa direction
          const [ux, uz] = x.kind === 'block' ? [(x.tx - x.x) / far, (x.ty - x.y) / far] : [x.tx, x.ty];
          const along = dx * ux + dz * uz;
          return along > -0.5 && Math.abs(dx * uz - dz * ux) < 1.4 ? ((along - 1.2) / 17) * 1000 : Infinity;
        };
        const flights = s.shots.filter((x) => !s.burned.includes(x.id)).map(arrival).filter((x) => x > -60);
        // Prochain départ : une braise met 1,3 s à tomber, une boule le temps du trajet (sous la gueule, elle passe au-dessus).
        const away = Math.hypot(pos.x - m.boss().x, pos.z - m.boss().z) - lore.mouth;
        const next = s.shoots ? s.active.map(([a]) => a - s.time).filter((x) => x > 0).map((x) => x + (lore.falls.includes(s.attack) ? 1300 : away > 0 ? (away / 17) * 1000 : 1e5)) : [];
        const { reel } = m.sim;
        if (reel) reeling += T;
        const melee = s.stun > 0 ? s.stun + 1200 + FIRST : reel ? reel.ms - reel.t + Math.max(0, s.cooldown) + FIRST : (s.shoots ? undefined : s.active?.map(([a]) => a - s.time).find((x) => x > -60)) ?? after;
        const struck = (w.id === 'arc' && lore.direct[s.attack]?.map(([a]) => a - s.time).find((x) => x > -60)) || Infinity; // de loin, ce choc-là compte autant que les projectiles
        const stare = s.gaze > s.time - 30 ? s.gaze - s.time : Infinity; // son regard : il faut lui tourner le dos à cet instant
        let danger = Math.min(melee, struck, stare, ...flights, ...next);
        if (s.attack !== swept.id || s.time < swept.time) swept = { id: s.attack, time: s.time, facing: m.sim.facing };
        swept.time = s.time;
        const spin = lore.spin[s.attack];
        if (spin && s.time < spin.from) swept.facing = m.sim.facing;
        // Quand rouler : le coup doit tomber au milieu de l'invincibilité (un coup long demande de partir plus tard).
        let blow = s.shoots ? undefined : s.active?.find(([a]) => a - s.time > -60);
        let tail = null;
        if (spin && s.time < s.active[0][1]) {
          const around = (Math.sign(spin.by) * (Math.atan2(pos.x - m.boss().x, pos.z - m.boss().z) - swept.facing - Math.PI) + 40 * Math.PI) % (2 * Math.PI);
          const share = around / Math.abs(spin.by);
          tail = share > 1.4 ? (share > 1.85 ? s.active[0][0] - s.time : null) : Math.min(s.active[0][1] - 30, Math.max(s.active[0][0], spin.from + 10 + Math.min(1, share) * (spin.to - spin.from))) - s.time;
          blow = [0, 60];
          if (tail !== null && !s.stun && !reel) danger = Math.min(tail, ...flights); // au contact aussi, il attend la queue, pas le début du coup
        }
        const press = Math.max(70, Math.min(175, w.dodge.iframeTo - 25 - (blow ? blow[1] - blow[0] : 0)));
        // Un colosse ne baisse la tête qu'après avoir frappé : le reste du temps, les pattes. Un coup trop chargé retomberait dans le vide.
        const colossus = foe === 'behemoth';
        const bowed = !colossus || s.stun > 700 || (s.attack === 'slam' && s.time > 1350 && s.time < 2100) ? (colossus && !s.stun ? 2500 - s.time : Infinity) : colossus && reel ? reel.ms - reel.t - 300 : 0;
        let best = null;
        for (const part of m.parts()) for (const d of part.discs) {
          if (d.y - d.r > 3.3 || (part.name === 'tête' && bowed <= 0)) continue;
          const gap = Math.hypot(d.x - pos.x, d.z - pos.z) - d.r;
          const sore = !plain && m.sim.wounds.open?.zone === part.name; // la plaie passe avant tout
          const wanted = sore ? 15 : part.name === target && !s.shown.includes(target) ? 12 : 0; // il fait le tour pour elle
          const score = gap - wanted - (!wanted && part.factor > 1 && (Math.max(0, gap - NEAR) / w.drawnSpeed) * 1000 + (s.gauge >= 1 ? 350 : 900) < danger ? 20 : 0); // la tête, s'il a le temps d'y aller
          if (!best || score < best.score) best = { score, gap, sore, head: part.name === 'tête', x: d.x - pos.x, z: d.z - pos.z };
        }
        const boss = m.boss();
        const to = best ?? { gap: 99, x: boss.x - pos.x, z: boss.z - pos.z };
        const len = Math.hypot(to.x, to.z) || 1;
        const input = { mx: 0, my: 0, aim: Math.atan2(to.z, to.x), rightHeld: false };
        // Arc : il reste entre 10 et 15 m, vise la tête (ou la partie demandée) et tourne autour.
        const bow = w.id === 'arc' && (() => {
          const part = (plain ? undefined : m.parts().find((p) => p.name === m.sim.wounds.open?.zone)) ?? m.parts().find((p) => p.name === target && !s.shown.includes(target)) ?? m.parts().find((p) => p.factor > 1);
          const d = part.discs.reduce((a, b) => (Math.hypot(a.x - pos.x, a.z - pos.z) < Math.hypot(b.x - pos.x, b.z - pos.z) ? a : b));
          const flat = Math.hypot(d.x - pos.x, d.z - pos.z);
          const [bx, bz] = [boss.x - pos.x, boss.z - pos.z];
          const far = Math.hypot(bx, bz);
          const [ux, uz] = [bx / far, bz / far];
          const drift = flat < 10 ? -1 : flat > 15 ? 1 : 0;
          return { sore: !plain && part.name === m.sim.wounds.open?.zone, aim: Math.atan2(d.z - pos.z, d.x - pos.x), pitch: Math.atan2(d.y - 1.5, flat), flat, far, side: [-uz, ux], walk: [ux * drift - uz * 0.6, uz * drift + ux * 0.6] };
        })();
        if (bow) Object.assign(input, { aim: bow.aim, pitch: bow.pitch, mx: bow.walk[0], my: bow.walk[1] });
        // La ruée ne le touche qu'en arrivant sur lui.
        const rush = lore.rush[s.attack] && s.time < (s.active.at(-1)?.[1] ?? 0) + 250 ? Math.max(0, lore.rush[s.attack] - s.time) + ((Math.hypot(boss.x - pos.x, boss.z - pos.z) - lore.nose) / (m.sim.dash || 17)) * 1000 : null;
        const busy = h.action === 'attack';
        const near = Math.min(5000, rush ?? tail ?? danger);
        const open = (bow && s.time >= 250) || style === 'anticipe' || !s.attack || s.time >= (s.active.at(-1)?.[1] ?? 0) + 250;
        const shield = w.guard && ((!s.shoots && s.active?.some(([a, b]) => s.time > a - 160 && s.time < b + 20)) || flights.some((x) => x < 160));
        // Duel de force : au contact, il se met à charger quand le monstre va attaquer, et lâche 130 ms avant qu'il touche.
        const until = s.shoots || !s.active?.length || spin || rush !== null || m.sim.attack?.steady ? null : s.active[0][0] - s.time;
        const lift = w.moves[(h.drawn ? w.drawn : w.sheathed).left].windup + at[1] + 160;
        const coming = !s.attack && !s.stun && !reel && s.cooldown < lift && s.cooldown > 0 && to.gap < NEAR + 1;
        if (duels && w.clash && !busy && h.action !== 'roll' && h.action !== 'hurt' && (coming || (until !== null && until > lift))) clashing = 1;
        else if (!busy || s.phase === 'recovery') clashing = -1;
        if (clashing > 0 && !flights.some((x) => x < 160) && (!s.attack || (until !== null && until > -40))) Object.assign(input, { left: !busy, leftHeld: until === null ? h.charge * T < 1800 : until > 130, aim: Math.atan2(boss.z - pos.z, boss.x - pos.x) });
        else if (w.guard && (((h.riposte > 0 || h.reply > 0) && (h.action === 'guard' || h.action === 'idle')) || h.move === 'counter' || h.move === 'counter2')) Object.assign(input, { left: true, rightHeld: h.action === 'guard', aim: Math.atan2(boss.z - pos.z, boss.x - pos.x) }); // droit sur le monstre : la gueule qu'il vient de parer est peut-être déjà derrière lui
        else if (shield) Object.assign(input, { rightHeld: true, aim: Math.atan2(boss.z - pos.z, boss.x - pos.x) });
        else if (bow && near < (rush === null ? press : lore.long.includes(s.attack) ? 330 : 175) && near > (rush === null ? -60 : -400) && h.action !== 'roll') { const ball = Math.min(...flights) < 175; Object.assign(input, { roll: true, mx: ball ? Math.cos(bow.aim) : bow.side[0], my: ball ? Math.sin(bow.aim) : bow.side[1], leftHeld: true }); } // une gerbe se traverse de face : de côté, on roule dans la boule voisine
        else if (bow && h.trace >= 1 && !m.arrows.beacon() && s.phase === 'charge' && near > 450) Object.assign(input, { right: true, leftHeld: true });
        else if (bow && h.quiver.wish !== coat) input.load = coat;
        else if (w.fury && !modest && h.fury && to.gap < NEAR + 0.6 && open && near > STORM + 100 && h.move !== w.fury.enter && Math.min(h.meter * w.fury.ms, (1000 * h.stamina) / w.fury.drain) < 3500 && h.action !== 'roll' && h.action !== 'hurt' && (!busy || s.phase !== 'windup')) input.burst = true;
        else if (w.fury && !modest && !h.fury && h.meter >= 1 && h.stamina > 70 && to.gap < NEAR + 1 && near > 700 && h.action !== 'roll' && h.action !== 'hurt' && (!busy || s.phase !== 'windup')) input.burst = true;
        else if (!modest && w.ultimate && h.meter >= 1 && (bow ? bow.flat < 20 : to.gap < NEAR + 0.6) && open && near > TOP + 100 && h.action !== 'roll' && h.action !== 'hurt' && (!busy || (s.phase !== 'windup' && s.phase !== 'charge'))) input.burst = true;
        else if ((bow ? bow.sore : best?.sore && best.gap < NEAR + 0.6) && open && near > BURST + 200 && h.action !== 'roll' && h.action !== 'hurt' && (!busy || (s.phase !== 'windup' && s.phase !== 'charge'))) input.burst = true;
        else if (bow && !busy) {
          const { seq } = plan(Math.max(0, near - 200), h.drawn ? 'sorti' : 'rangé');
          const first = h.stamina > 32 ? seq[0] : seq[0] && { side: 'left', level: Math.min(1, seq[0].level) };
          if (first && open) { goal = first.level; Object.assign(input, first.side === 'right' ? { right: true } : { left: true, leftHeld: goal > 0 }); }
        } else if (bow && busy && s.phase !== 'windup' && s.phase !== 'charge') {
          const wait = Math.max(0, w.moves[h.move].windup + lastTo(h.move) + w.moves[h.move].chain - h.t * T);
          const { seq } = plan(Math.max(0, near - 200 - wait), h.move);
          const first = h.stamina > 32 ? seq[0] : seq[0] && { side: 'left', level: Math.min(1, seq[0].level) };
          if (first && open && wait < 100) { goal = first.level; Object.assign(input, first.side === 'right' ? { right: true } : { left: true, leftHeld: goal > 0 }); }
        } else if (!w.guard && !bow && rush !== null && lore.long.includes(s.attack)) { // une ruée se quitte de côté : rouler vers lui le laisse sous ses sabots
          if (rush < 330 && rush > -300 && h.action !== 'roll') Object.assign(input, { roll: true, mx: -to.z / len, my: to.x / len });
        } else if (!w.guard && !bow && danger < press && danger > 40 && h.action !== 'roll') Object.assign(input, { roll: true, mx: to.x / len, my: to.z / len });
        else if (busy && (s.phase === 'windup' || s.phase === 'charge')) input.leftHeld = goal > 0 && h.charge * T < at[goal] + T;
        else if (w.id === 'lames' && open && !busy && h.action !== 'roll' && to.gap > 2.4 && to.gap < 5 && danger > 900) input.right = true; // bond
        else if (to.gap > NEAR) Object.assign(input, { mx: to.x / len, my: to.z / len, sprint: to.gap > 9 });
        else if (open) {
          const wait = busy ? Math.max(0, w.moves[h.move].windup + lastTo(h.move) + w.moves[h.move].chain - h.t * T) : 0;
          const { seq } = plan(Math.min(danger - 200, best?.head ? bowed : Infinity) - wait, busy ? h.move : h.drawn ? 'sorti' : 'rangé', h.fury);
          if (seq.length && wait < 100 && h.action !== 'hurt') { // il ne joue que le premier coup, puis recalcule
            goal = seq[0].level;
            Object.assign(input, seq[0].side === 'right' ? { right: true } : { left: true, leftHeld: goal > 0 });
          }
        }
        if (spells && !h.rest.casque && !s.stun && s.gauge < 0.9 && to.gap < 10 && danger > 1000 && !busy) input.cast = 'casque';
        else if (spells && !h.rest.plastron && danger < 100 && danger > 0 && h.action !== 'roll' && h.action !== 'guard') input.cast = 'plastron';
        if (potions && h.hp <= 65 && !busy && danger > 600 && h.action !== 'roll' && !input.cast) Object.assign(input, { left: false, right: false, rightHeld: false, sprint: false, drink: 'petite' });
        if (h.thirst && danger > 200) Object.assign(input, { left: false, right: false, rightHeld: false });
        if (input.cast) casts[input.cast] = (casts[input.cast] ?? 0) + 1;
        if (human && m.sim.serial !== turn) { turn = m.sim.serial; bold = Math.random() < 0.33; }
        if (human && !bold && !s.stun && !reel && !m.sim.tired) Object.assign(input, { left: false, right: false, leftHeld: false, burst: false });
        if (stare < 170 && !busy && h.action !== 'roll') Object.assign(input, { left: false, right: false, leftHeld: false, rightHeld: false, burst: false, roll: false, mx: 0, my: 0, aim: Math.atan2(pos.z - boss.z, pos.x - boss.x) });
        if (h.stone > stoned) petrified++;
        stoned = h.stone;
        const n = m.struck.length;
        const gash = m.sim.wounds.open;
        if (h.action === 'duel') Object.assign(input, { roll: false, burst: false, rightHeld: false, left: Math.floor(t / 150) !== Math.floor((t - T) / 150) }); // bras de fer : 6,7 appuis par seconde
        m.play(input);
        m.step(T);
        moods[m.sim.rage ? 'rage' : m.sim.tired ? 'tired' : 'calm'] += T / 1000;
        if (m.sim.rage && !was) moods.rages++;
        was = m.sim.rage;
        if (gash) for (const x of m.struck.slice(n)) if (x.part === gash.zone) { sores.at(-1).damage += x.damage; if (x.burst) sores.at(-1).burst = Math.round((30_000 - gash.left) / 100) / 10; }
        if (m.sim.wounds.open && m.sim.wounds.open !== gash) sores.push({ zone: m.sim.wounds.open.zone, at: Math.round(t / 1000), damage: 0 });
        if (loading && h.action !== 'reload' && h.quiver.left >= 9) quivers[h.quiver.coat] = (quivers[h.quiver.coat] ?? 0) + 1;
        loading = h.action === 'reload';
        for (const x of m.struck.slice(n)) { const key = x.move === w.burst ? 'Rupture' : x.move === w.ultimate?.move || (w.fury && x.move === w.fury.finale) ? 'ultime' : w.fury && !x.move ? 'roulade' : w.fury && ['unleash', 'fang1', 'fang2', 'whirl', 'dash'].includes(x.move) ? 'furie' : w.guard && (x.move?.startsWith('counter') || x.move === w.guard.reply) ? 'riposte' : `charge ${x.level}`; shares[key] = (shares[key] ?? 0) + x.damage; }
        if (m.struck.length > n) { levels[s.level]++; moves[h.move] = (moves[h.move] ?? 0) + m.struck.at(-1).damage; }
      }
      const by = {};
      const zones = {};
      for (const x of m.struck) {
        const id = x.attack ?? 'entre deux';
        (by[id] ??= { hits: 0, damage: 0, head: 0 }).hits++;
        by[id].damage += x.damage;
        if (x.part === 'tête') by[id].head++;
        zones[x.part] = (zones[x.part] ?? 0) + x.damage;
      }
      return { petrified, moods, hurts, style, seconds: t / 1000, full, taken, seen, by, zones, broke, casts, sores, reeling, levels, moves, shares, quivers, duels: m.tally.perfect, end: m.state(), top: Math.max(0, ...m.struck.map((x) => x.damage)), drunk: 10 - m.hero.h.flasks.petite };
    }, { human, gear, foe, lore: loreOf(foe), seconds, style, w: weapon, target, spells, potions, calm, whole, plain, meek, duels, modest, coat }) });
    }
  }));
  if (many) {
    console.log(`${weapon.name}, équipement du rang d'avant : ${geared ? 'oui' : 'non'}\nmonstre      rang  PV     durées (s)    dégâts/s  PV pour 135 s  temps forts/min  rages  reçu      étourdi`);
    for (const foe of group) {
      const rs = done.filter((r) => r.foe === foe);
      const mean = (f) => rs.reduce((s, r) => s + f(r), 0) / rs.length;
      const dps = mean((r) => (r.full - r.end.hp) / r.seconds);
      const peaks = mean((r) => (2 * r.moods.rages + r.end.stuns + r.sores.length + Object.keys(r.broke).length) / (r.seconds / 60)); // rage, fatigue, étourdissement, plaie, partie cassée
      console.log(`${foe.padEnd(12)} ${BOSSES[foe].rank}     ${String(rs[0].full).padEnd(6)} ${rs.map((r) => Math.round(r.seconds) + (r.end.over === 'won' ? '' : r.end.over === 'lost' ? ' PERDU' : ' pas fini')).join(' · ').padEnd(13)} ${dps.toFixed(1).padEnd(9)} ${String(Math.round((dps * 135) / 100) * 100).padEnd(14)} ${peaks.toFixed(1).padEnd(16)} ${rs.map((r) => r.moods.rages).join('/').padEnd(6)} ${rs.map((r) => r.taken).join('/').padEnd(9)} ${rs.map((r) => r.end.stuns).join('/')}`);
    }
  } else {
  const [foe] = group;
  const runs = done.toSorted((a, b) => a.style.localeCompare(b.style));
  console.log(`${weapon.name} contre ${foe}${target && `, vise : ${target}`}`);
  for (const r of runs) {
    const dealt = r.full - r.end.hp;
    console.log(`${r.style} · ${Math.round(r.seconds)} s : ${dealt}/${r.full} PV, ${(dealt / r.seconds).toFixed(1)} dégâts/s, reçu ${r.taken}, vies ${r.end.lives}, ${r.end.over ?? 'pas fini'} · touché ${r.end.hits}, étourdi ${r.end.stuns} fois, bloqué ${r.end.blocks}, parfaits ${r.end.feats}, plus gros coup ${r.top}${weapon.charge ? ` · touches par charge ${r.levels.join('/')}` : ''}`);
    console.log(`   part des dégâts : ${Object.entries(r.shares).sort().map(([id, x]) => `${id} ${Math.round((100 * x) / dealt)} %`).join(', ')}${weapon.clash ? ` · duels de force gagnés : ${r.duels}` : ''}`);
    if (weapon.quiver) console.log(`   carquois : ${Object.entries(r.quivers).map(([id, x]) => `${id} ${x}`).join(', ')}`);
    console.log(`   touché par : ${Object.entries(r.hurts).map(([id, at]) => `${id} ${r.seen[id] ? `(vue ${r.seen[id]} fois) ` : ''}à ${at.join(', ')} ms`).join(' ; ') || 'rien'}`);
    if (r.petrified) console.log(`   pétrifié ${r.petrified} fois`);
    console.log(`   dégâts par coup : ${Object.entries(r.moves).map(([id, x]) => `${id} ${x}`).join(', ')}`);
    console.log(`   dégâts par zone : ${Object.entries(r.zones).map(([id, x]) => `${id} ${x}`).join(', ')} · cassé : ${Object.entries(r.broke).map(([id, s]) => `${id} à ${s} s`).join(', ') || 'rien'}${potions ? ` · potions bues : ${r.drunk}` : ''}${spells ? ` · sorts : ${JSON.stringify(r.casts)}` : ''}`);
    console.log(`   plaies : ${r.sores.map((x) => `${x.zone} à ${x.at} s (${x.damage} dégâts dedans, ${x.burst === undefined ? 'pas éclatée' : `éclatée après ${x.burst} s`})`).join(', ') || 'aucune'} · chancelle ${(r.reeling / 1000).toFixed(1)} s`);
    for (const [id, x] of Object.entries(r.by)) {
      const n = r.seen[id];
      console.log(`   ${id.padEnd(11)} ${n ? `vue ${n} fois : ${(x.hits / n).toFixed(1)} coups et ${Math.round(x.damage / n)} dégâts par attaque` : `${x.hits} coups, ${x.damage} dégâts`} (tête : ${x.head})`);
    }
  }
  }
} finally {
  await browser.close();
  await server.close();
}
