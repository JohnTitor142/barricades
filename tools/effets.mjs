// Effets des attaques : captures de chaque attaque, et contrôles (rien ne flotte, tout s'efface, chaque attaque a son effet).
// node tools/effets.mjs [dossier de captures, ou -] [monstre] [attaque,attaque] [inclinaison] [largeur vue] [rotation de la vue]
// Environ 15 s par monstre ; plusieurs lancements en parallèle ne se gênent pas.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { BOSSES } from '../shared/src/content/bosses.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out = '-', only = '', some = '', tilt = '12', view = '42', yaw = '0'] = process.argv.slice(2);
if (out !== '-') mkdirSync(out, { recursive: true });
// Distance du chasseur (négative : derrière le monstre) et instants photographiés.
const PLAN = {
  vouivre: { snap: [9, 620, 700, 800], cleave: [10, 1050, 1200, 1340], lash: [10, 720, 860, 980], bite: [9, 780, 900, 1290], gust: [5, 960, 1100, 1300], pounce: [12, 500, 850, 1050], hop: [6, 260, 420, 620], flip: [9, 700, 970, 1040], dive: [18, 700, 2440, 2640], charge: [20, 900, 1400, 1900], embers: [18, 760, 1350, 2000], breath: [15, 1250, 1650, 2100], rain: [14, 960, 1700, 2700], fury: [12, 860, 1050, 1300] },
  behemoth: { slam: [18, 1360, 1480, 1700], tail: [-20, 1200, 1400, 1600], stomp: [10, 910, 1460, 2600], charge: [40, 1200, 1900, 2600] },
};
// Les autres monstres : distance et instants sont déduits de leur fiche.
for (const sheet of Object.values(BOSSES)) PLAN[sheet.id] ??= Object.fromEntries(sheet.attacks.map((a) => {
  const able = (angle) => Array.from({ length: 60 }, (_, d) => d).filter((d) => d >= 3 && a.range(d, angle, () => 0));
  const [ahead, behind] = [able(0), able(Math.PI)];
  const far = ahead.length ? ahead[Math.floor(ahead.length * 0.4)] : behind.length ? -behind[Math.floor(behind.length * 0.4)] : 10;
  const first = a.active[0]?.[0] ?? a.shoots?.volleys[0].at ?? 820;
  const last = a.active.at(-1)?.[0] ?? a.shoots?.volleys.at(-1).at ?? 1100;
  const times = a.flight ? [a.flight.from + 350, first + 30, first + 250] : a.rush ? [a.rush.from + 100, (a.rush.from + a.rush.to) / 2, a.rush.to + 60] : a.shoots ? [first + 30, last + 60, last + 700] : last > first ? [first + 30, last + 30, last + 300] : [first - 150, first + 30, first + 300];
  return [a.id, [far, ...times]];
}));
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false, hmr: false } });
await server.listen();
const browser = await chromium.launch();
let bad = 0;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', (e) => { bad++; console.error('ERREUR DE PAGE', e.message); });
  await page.goto(`${server.resolvedUrls.local[0]}?bourg=non`, { timeout: 120_000 });
  await page.waitForFunction(() => { const why = document.getElementById('error')?.textContent; if (why && !window.maquette3d) throw new Error(why); return window.maquette3d; }, null, { timeout: 90_000 });
  for (const [foe, attacks] of Object.entries(PLAN)) {
    if (only && only !== foe) continue;
    await page.evaluate((foe) => window.maquette3d.summon(foe), foe);
    for (const [id, [far, ...times]] of Object.entries(attacks)) {
      if (some && !some.split(',').includes(id)) continue;
      const { shots, most, floating, left } = await page.evaluate(([foe, id, far, times, angles, photos]) => {
        const m = window.maquette3d;
        const tick = () => { m.hero.h.hp = 100; m.step(1000 / 60); };
        m.stop();
        m.choose(foe);
        document.getElementById('auto').checked = false;
        document.getElementById('training').checked = true;
        m.place(0, 0, 0, -Math.abs(far), far > 0 ? 0 : Math.PI);
        m.sim.hp = 1e6;
        Object.assign(m.view.goal, angles);
        Object.assign(m.view.now, angles);
        m.play({});
        m.begin(id);
        const shots = [];
        let [most, floating] = [0, 0];
        for (let n = 0; n < 900 && m.state().attack; n++) {
          tick();
          most = Math.max(most, m.volumes.count);
          floating = Math.max(floating, m.volumes.floating());
          if (photos && m.state().time >= times[shots.length]) { m.advance(1); shots.push(document.getElementById('view').toDataURL()); }
        }
        for (let n = 0; n < 240; n++) tick(); // 4 s plus tard, il ne doit rien rester
        return { shots, most, floating, left: m.volumes.count };
      }, [foe, id, far, times, { yaw: Number(yaw), tilt: Number(tilt), view: Number(view) }, out !== '-']);
      const ok = most > 0 && !floating && !left;
      if (!ok) bad++;
      console.log(`${ok ? 'ok ' : 'NON'} ${foe}/${id} : ${most} éléments au plus, ${floating} cailloux ou marques en l'air, ${left} restants`);
      if (out === '-') continue;
      const sheet = await browser.newPage({ viewport: { width: 1920, height: 360 } });
      await sheet.setContent(`<body style="margin:0;display:flex">${shots.map((s) => `<img src="${s}" style="width:640px;image-rendering:pixelated">`).join('')}`);
      await sheet.screenshot({ path: `${out}/${foe}-${id}.png` });
      await sheet.close();
    }
    if (some) continue;
    // Une plaie sur chaque zone, chaque altération, chaque partie cassée, puis il meurt : une image, un son ou un os absent arrêterait le jeu.
    const broken = await page.evaluate(() => {
      const m = window.maquette3d;
      const [parts, run] = [m.sim.sheet.parts.map((p) => p.id), (n) => { for (let i = 0; i < n; i++) { m.hero.h.hp = 100; m.step(1000 / 60); } }];
      try {
        for (const zone of m.sim.sheet.wound ? new Set(m.parts().map((p) => p.name)) : []) { m.sim.wounds.open = { zone, left: 300, worn: 0 }; run(25); m.sim.wounds.open = null; run(3); }
        for (const kind of ['poison', 'paralysie', 'sommeil', 'explosion']) { m.sim.ailing.flare = { n: m.sim.ailing.flare.n + 1, kind, part: m.parts()[0].name }; run(20); }
        for (const part of parts) { m.sim.wear[part] = 1; run(30); }
        const missing = parts.filter((p) => !m.state().shown.includes(p));
        m.sim.hp = 0;
        run(120);
        m.advance(1);
        return missing.length ? `pas cassé : ${missing}` : '';
      } catch (e) { return e.message; }
    });
    if (broken) bad++;
    console.log(`${broken ? 'NON' : 'ok '} ${foe} : plaies, altérations, parties cassées puis mort ${broken}`);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exitCode = bad ? 1 : 0;
