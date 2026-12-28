// Mesure dans la maquette 3D : pour chaque attaque et chaque place du chasseur, combien de millisecondes a-t-on
// pour appuyer sur la roulade ? (le témoin « immobile » doit être touché)   node tools/dodge.mjs [monstre] [epee|lames|lance|arc] [texte à chercher dans les cas]
// `series` : attaque en plusieurs coups, traversée d'une seule série de roulades (l'esquive s'use) ; marge = avance possible sur chaque coup.
// Avec la lance, mesure aussi la garde : tenue 250 ms après le signal, bloque-t-elle ? et combien de ms pour la garde parfaite ?
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { BITES, BOSSES } from '../shared/src/content/bosses.ts';
import { BALL, BOLT } from '../shared/src/shots.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const REACTION = 250;
// signal = instant où l'attaque se reconnaît et ne change plus ; pass = numéro du passage qui touche
const CASES = {
  vouivre: [
    ...[6, 8, 10, 12].map((d) => ({ id: 'snap', label: `croc, ${d} m`, x: 0, z: d, pass: 0, signal: 200, until: 730 })),
    ...[5, 8, 11, 14].map((d) => ({ id: 'cleave', label: `devant, ${d} m`, x: 0, z: d, pass: 0, signal: 520, until: 1370 })),
    ...[-9, 9].map((x) => ({ id: 'cleave', label: `côté ${x < 0 ? 'droit' : 'gauche'}, 9 m`, x, z: 0, pass: 0, signal: 520, until: 1370, face: true })),
    // La queue balaie aussi juste après une ruée ou une morsure : le chasseur est alors dans son dos.
    ...[6, 9, 12].map((d) => ({ id: 'cleave', label: `derrière, ${d} m`, x: 0, z: -d, pass: 0, signal: 520, until: 1370, face: true })),
    { id: 'cleave', label: 'collé aux pattes, 3 m', x: 0, z: 3, pass: 0, signal: 520, until: 1370 },
    ...[[0, 5], [0, 7], [0, 9], [7, 0], [-7, 0], [0, 3]].map(([x, z]) => ({ id: 'cleave', label: `queue tranchée (${x}, ${z})`, x, z, pass: 0, signal: 520, until: 1370, broken: 'queue' })),
    ...[[0, -6], [0, -9], [0, -12], [9, 0], [-9, 0], [0, 9], [0, -3]].map(([x, z]) => ({ id: 'lash', label: `retour, place (${x}, ${z})`, x, z, pass: 0, signal: 190, until: 1020 })),
    ...BITES.flatMap((b, pass) => [6.5, 9, 11].map((d) => ({ id: 'bite', label: `morsure ${pass + 1}, ${d} m`, x: 0, z: d, pass, signal: b - 450, until: b + 40 }))),
    ...[[0, 2.5], [0, 5], [3, 0], [-3, 0], [0, -3], [9, 0], [-9, 0], [0, 8]].map(([x, z]) => ({ id: 'gust', label: `souffle, place (${x}, ${z})`, x, z, pass: 0, signal: 540, until: 1030 })),
    // Bond : elle ne vise plus à 300 ms et décolle à 740.
    ...[9, 12, 15, 18, 21].map((d) => ({ id: 'pounce', label: `bond, ${d} m`, x: 0, z: d, pass: 0, signal: 300, until: 1080 })),
    ...[4, 6, 8, 10, 12, 14].map((d) => ({ id: 'flip', label: `volte, ${d} m`, x: 0, z: d, pass: 0, signal: 540, until: 1190 })),
    ...[3, 14, 20, 30].map((d) => ({ id: 'dive', label: `piqué, ${d} m`, x: 0, z: d, pass: 0, signal: 1900, until: 2490 })),
    // Projectiles : `shot` = rang du projectile mesuré dans l'attaque (la gueule est à 11,2 m, une boule fait 17 m/s, une braise tombe en 1,3 s).
    ...[[750, 1], [1250, 2], [1950, 5]].flatMap(([at, shot], i) => [13, 16, 24, 40].map((d) => ({ id: 'embers', label: `boule ${i + 1}${i === 2 ? ' (éventail)' : ''}, ${d} m`, x: 0, z: d, shot, fan: i === 2 ? 2 : 0, signal: at - 350, until: at + ((d - 11.2) / 17) * 1000 + 120 }))),
    { id: 'embers', label: 'boule 1, sous sa gueule', x: 0, z: 6, shot: 1, signal: 400, until: 1300 },
    ...[[0, 5], [0, 9], [0, 13], [0, 18], [0, 26], [10, 10], [-10, 10]].map(([x, z]) => ({ id: 'breath', label: `jet, place (${x}, ${z})`, x, z, pass: 0, signal: 700, until: 2090, stay: true })),
    ...[8, 20].map((d) => ({ id: 'rain', label: `braise, ${d} m`, x: 0, z: d, shot: 1, signal: 900, until: 2350 })),
    // Ruée : elle ne vise plus à 500 ms et part à 800 ; il faut s'écarter avant qu'elle arrive.
    ...[14, 18, 24, 32, 40].map((d) => ({ id: 'charge', label: `ruée, ${d} m`, x: 0, z: d, pass: 0, signal: 500, until: 2040 })),
    { id: 'charge', label: 'ruée, fuite en course', x: 0, z: 18, pass: 0, signal: 500, until: 2040, run: 'course' },
    ...[6.5, 9, 11].map((d) => ({ id: 'bite', label: `les 3 morsures de suite, ${d} m`, x: 0, z: d, series: BITES, until: 2350 })),
    ...[16, 24].map((d) => ({ id: 'embers', label: `les 3 salves de suite, ${d} m`, x: 0, z: d, series: [750, 1250, 1950].map((at) => at + ((d - 11.2) / 17) * 1000), until: 3350 })),
    ...[8, 20].map((d) => ({ id: 'rain', label: `les 5 braises de suite, ${d} m`, x: 0, z: d, series: [900, 1250, 1600, 1950, 2300].map((at) => at + 1300), until: 4000 })),
    ...['course', 'sprint'].map((run) => ({ id: 'dive', label: `piqué, fuite en ${run}`, x: 0, z: 15, pass: 0, signal: 1900, until: 2490, run })),
  ],
  behemoth: [[0, 8], [0, 12], [0, 16.5], [0, 21], [7, 12], [-7, 12]].map(([x, z]) => ({ id: 'slam', label: `poings, place (${x}, ${z})`, x, z, pass: 0, signal: 900, until: 1370 })).concat(
    [[0, -9], [0, -14], [0, -20], [12, -12], [-12, -12]].map(([x, z]) => ({ id: 'tail', label: `queue, place (${x}, ${z})`, x, z, pass: 0, signal: 450, until: 1560 })),
    [900, 1450, 2450].flatMap((b, pass) => [[8, 6], [-8, 6], [0, 9], [0, -9], [9, -3]].map(([x, z]) => ({ id: 'stomp', label: `piétine ${pass + 1}, place (${x}, ${z})`, x, z, pass, signal: b - 450, until: b + 30 }))),
    [[8, 6], [0, 9], [0, -9], [9, -3]].map(([x, z]) => ({ id: 'stomp', label: `les 3 pas de suite, place (${x}, ${z})`, x, z, series: [900, 1450, 2450], until: 2600 })),
    // Il ne vise plus à 750 ms et part à 1100. En place, puis en fuyant de côté.
    [37, 43, 50, 60].flatMap((d) => [{ id: 'charge', label: `charge, ${d} m`, x: 0, z: d, pass: 0, signal: 750, until: 2900 }, { id: 'charge', label: `charge, ${d} m, fuite`, x: 0, z: d, pass: 0, signal: 750, until: 2900, run: 'course' }])),
};

const foe = process.argv[2] ?? 'vouivre';
const weapon = process.argv[3] ?? 'epee';
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false, hmr: false } });
await server.listen();
const browser = await chromium.launch();
const only = process.argv[4]; // ne garde que les cas dont le nom contient ce texte
// Les autres monstres : des places essayées pour chaque coup de leur fiche ; seules restent celles où un chasseur immobile est touché.
CASES[foe] ??= BOSSES[foe].attacks.flatMap((a) => {
  const spots = (far) => far.flatMap((d) => [0, 45, 90, 135, 180, -90].map((deg) => [Math.round(10 * d * Math.sin((deg * Math.PI) / 180)) / 10, Math.round(10 * d * Math.cos((deg * Math.PI) / 180)) / 10]));
  const shots = (a.shoots?.volleys ?? []).flatMap((v, i) => {
    const before = a.shoots.volleys.slice(0, i).reduce((n, w) => n + (w.kind === 'drop' ? 1 + (w.extra ?? 0) : (w.fan ?? 1)), 0);
    const reach = a.shoots.muzzle * BOSSES[foe].size;
    return (v.kind === 'drop' ? [8, 20] : [reach + 4, reach + 12, reach + 24].map(Math.round)).map((d) => ({ id: a.id, label: `tir ${i + 1}, ${d} m`, x: 0, z: d, shot: before + Math.ceil((v.fan ?? 1) / 2), fan: Math.floor((v.fan ?? 1) / 2), signal: v.kind === 'drop' ? v.at : v.at - 350, until: v.at + (v.kind === 'drop' ? 1450 : ((d - reach) / BALL.speed) * 1000 + 160), auto: a.id }));
  });
  // Une toupie qui avance : ses coups à la file, une roulade pour chacun.
  const row = (a.rush || a.hops) && a.active.length > 1 ? [6, 10].map((d) => ({ id: a.id, label: `ses ${a.active.length} coups de suite, ${d} m`, x: 0, z: d, series: a.active.map(([from]) => from), until: a.active.at(-1)[1] + 100 })) : [];
  // L'éclair en retard : le signal est la marque au sol. Le coup qui la laisse ne compte pas : il est mesuré à part.
  const bolts = (a.bolts ?? []).flatMap(({ at }, i) => spots([2, 5, 8, 12]).map(([x, z]) => ({ id: a.id, label: `éclair ${i + 1}, place (${x}, ${z})`, x, z, shot: i + 1, alone: true, spared: at + 200, signal: at, until: at + BOLT.waitMs + BOLT.burnMs + 20, auto: `${a.id} éclair` }))); // une seule de ses marques à portée suffit
  return shots.concat(bolts, row, a.active.flatMap(([from, to], pass) => { // une attaque peut frapper ET tirer
    // Le signal : il a fini de viser pour ce coup, et le geste se reconnaît (450 ms avant, au plus tard).
    let aim = 0;
    for (let ms = pass ? a.active[pass - 1][1] : 0; ms < from; ms += 10) if (a.aims(ms)) aim = ms + 10;
    const signal = Math.max(aim, a.flight?.lock ?? 0, a.rush ? a.rush.from - 350 : from - 450);
    return (a.rush && a.active.length === 1 ? [10, 12, 20, 30].map((d) => [0, d]) : a.flight ? [[0, 3], [0, 15], [0, 25]] : spots([3, 6, 9, 12, 16])).map(([x, z]) => ({ id: a.id, label: `coup ${pass + 1}, place (${x}, ${z})`, x, z, pass, signal, until: a.rush ? Math.min(to + 40, signal + 3500) : Math.min(to, from + 1500) + 40, auto: `${a.id} ${pass + 1}` }));
  }));
});
const cases = CASES[foe].filter((c) => !only || `${c.id} ${c.label}`.includes(only));
if (!cases.length) { console.error(`NON aucun cas ne contient « ${only} »`); process.exit(1); } // sinon, un silence passerait pour un succès
const WORKERS = 4;
let bad = 0;
try {
  const results = await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
    const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
    await page.goto(`${server.resolvedUrls.local[0]}?bourg=non`, { timeout: 120_000 });
    await page.waitForFunction(() => { const why = document.getElementById('error')?.textContent; if (why && !window.maquette3d) throw new Error(why); return window.maquette3d; }, null, { timeout: 40_000 });
    await page.evaluate((foe) => window.maquette3d.summon(foe), foe);
    return page.evaluate(({ cases, foe, weapon, reaction }) => {
      const m = window.maquette3d;
      const tick = 1000 / 60;
      m.stop();
      m.pick(weapon);
      m.choose(foe);
      document.getElementById('auto').checked = false;
      // Roulade à l'instant `press` dans la direction (dx, dz) ; null = immobile.
      const run = (c, press, dx, dz) => {
        m.place(c.x, c.z, 0, 0, 0);
        const base = m.sim.shotId;
        for (const id in m.sim.wear) m.sim.wear[id] = Number(id === c.broken);
        m.sim.hp = 1e6; // la roulade des lames blesse : il mourrait pendant la mesure
        m.begin(c.id);
        m.play(null);
        m.keys.clear();
        if (c.run) m.keys.add('KeyD'); // il fuit de côté
        if (c.run === 'sprint') m.keys.add('ShiftLeft');
        for (let t = 0; t < c.until + tick; t += tick) {
          if (press !== null && t >= press && t < press + tick) m.play({ roll: true, mx: dx, my: dz });
          else if (press !== null && t >= press + tick) m.play({});
          if ((c.pass && t < c.signal) || t < c.spared) m.hero.h.grace = 2; // les coups d'avant le renverseraient, et il serait intouchable pour celui qu'on mesure
          m.step(tick);
          if (!c.shot) m.sim.shots = m.sim.shots.filter((s) => s.kind !== 'bolt'); // la foudre du coup d'avant le rendrait intouchable
          if (c.shot) m.sim.shots = m.sim.shots.filter((s) => (c.alone ? s.id === base + c.shot : s.id >= base + c.shot - (c.fan ?? 0))); // sans les précédents : touché, on est intouchable un instant
        }
        return c.shot ? m.state().burned.includes(base + c.shot) : m.state().touched.includes(c.pass);
      };
      // Garde levée à `press` et tenue, face au monstre : [touché ?, garde parfaite ?] pour le passage mesuré.
      const guard = (c, press) => {
        m.place(c.x, c.z, 0, 0, 0);
        for (const id in m.sim.wear) m.sim.wear[id] = Number(id === c.broken);
        m.begin(c.id);
        let before = null;
        for (let t = 0; t < c.until + tick; t += tick) {
          m.play(t >= press ? { rightHeld: true, aim: Math.atan2(m.boss().z - m.hero.pos.z, m.boss().x - m.hero.pos.x) } : {});
          if (t >= press) before ??= m.state();
          if (c.pass && t < c.signal) m.hero.h.grace = 2;
          m.step(tick);
        }
        return [m.state().hits > before.hits, m.state().feats > before.feats];
      };
      // Une roulade `lead` ms avant chaque coup, en marchant dans la même direction le reste du temps ; vrai si aucun ne touche.
      const chain = (c, lead, dx, dz, beats = c.series) => {
        m.place(c.x, c.z, 0, 0, 0);
        m.sim.hp = 1e6;
        for (const id in m.sim.wear) m.sim.wear[id] = 0;
        m.begin(c.id);
        const before = m.state().hits;
        for (let t = 0; t < c.until + tick; t += tick) {
          m.play(beats.some((b) => t >= b - lead && t < b - lead + tick) && lead ? { roll: true, mx: dx, my: dz } : (lead ? { mx: dx, my: dz } : {}));
          m.step(tick);
        }
        return m.state().hits === before;
      };
      const seen = {}; // places déjà gardées pour chaque coup d'un monstre au plan automatique
      return cases.flatMap((c) => {
        if (c.auto) { // jamais touché là, ou assez de places déjà mesurées
          seen[c.auto] ??= 0;
          if (seen[c.auto] >= 2 || !run(c, null, 0, 0)) return [];
          seen[c.auto]++;
        }
        const l = Math.hypot(c.x, c.z);
        const [ux, uz] = [c.x / l, c.z / l];
        if (c.series) {
          const windows = Object.entries({ 'vers lui': [-ux, -uz], 'en arrière': [ux, uz], 'à gauche': [-uz, ux], 'à droite': [uz, -ux] }).map(([name, [dx, dz]]) => {
            let [len, best] = [0, 0];
            for (let lead = tick; lead < 420; lead += tick) best = Math.max(best, len = chain(c, lead, dx, dz) ? len + tick : 0);
            return `${name} ${Math.round(best)}`;
          });
          for (const [name, dx, dz] of [['gauche', -uz, ux], ['droite', uz, -ux]]) { // l'économe : il marche, et ne roule que pour le dernier coup
            let [len, best] = [0, 0];
            for (let lead = tick; lead < 420; lead += tick) best = Math.max(best, len = chain(c, lead, dx, dz, c.series.slice(-1)) ? len + tick : 0);
            windows.push(`une seule, à ${name} ${Math.round(best)}`);
          }
          let shield = null;
          if (weapon === 'lance') { // écu levé du premier au dernier coup
            m.place(c.x, c.z, 0, 0, 0);
            m.begin(c.id);
            const before = m.state().hits;
            for (let t = 0; t < c.until + tick; t += tick) {
              m.play(t < c.series[0] - 300 ? {} : { rightHeld: true, aim: Math.atan2(m.boss().z - m.hero.pos.z, m.boss().x - m.hero.pos.x) });
              m.step(tick);
            }
            shield = { blocked: m.state().hits === before, perfect: 0 };
          }
          return { shield, label: `${c.id} · ${c.label}`, still: !chain(c, 0, 0, 0), windows };
        }
        const windows = Object.entries({ 'vers lui': [-ux, -uz], 'en arrière': [ux, uz], 'à gauche': [-uz, ux], 'à droite': [uz, -ux] }).map(([name, [dx, dz]]) => {
          let len = 0;
          let best = [0, 0];
          const step = c.alone ? 5 * tick : tick; // une seconde pour quitter la marque : inutile d'essayer chaque image
          for (let t = c.signal + reaction; t <= c.until; t += step) {
            len = run(c, t, dx, dz) ? 0 : len + step;
            if (len > best[0]) best = [len, t];
          }
          return `${name} ${Math.round(best[0])}`;
        });
        let shield = null;
        if (weapon === 'lance') {
          let perfect = 0;
          for (let t = c.signal + reaction; t <= c.until; t += tick) if (guard(c, t)[1]) perfect += tick;
          shield = { blocked: !guard(c, c.signal + reaction)[0], perfect: Math.round(perfect) };
        }
        return { shield, label: `${c.id} · ${c.label}`, still: run(c, null, 0, 0), windows };
      });
    }, { cases: cases.filter((_, i) => i % WORKERS === w), foe, weapon, reaction: REACTION });
  }));
  const harmless = [...new Set(cases.flatMap((c) => c.auto ?? []))].filter((what) => !cases.some((c) => c.auto === what && results.flat().some((r) => r.label === `${c.id} · ${c.label}`)));
  for (const what of harmless) { bad++; console.log(`NON ${what} ne touche personne, d'aucune place essayée`); }
  for (const r of results.flat().sort((a, b) => a.label.localeCompare(b.label))) {
    const ok = !r.still || r.shield?.blocked || r.windows.some((x) => Number(x.split(' ').at(-1)) >= 100);
    if (!ok) bad++;
    console.log(`${ok ? 'ok ' : 'NON'} ${r.label.padEnd(30)} immobile : ${r.still ? 'touché' : 'épargné'}   marge (ms) : ${r.windows.join(', ')}${r.shield && r.still ? `   garde : ${r.shield.blocked ? 'bloque' : 'NE BLOQUE PAS'}, parfaite ${r.shield.perfect} ms` : ''}`);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exitCode = bad ? 1 : 0;
