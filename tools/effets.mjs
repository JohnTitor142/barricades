// Effets des attaques : captures de chaque attaque, et contrôles (rien ne flotte, tout s'efface, chaque attaque a son effet).
// node tools/effets.mjs [dossier de captures, ou -] [vouivre|behemoth] [attaque,attaque] [inclinaison] [largeur vue] [rotation de la vue]
// Environ 15 s par monstre ; plusieurs lancements en parallèle ne se gênent pas.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out = '-', only = '', some = '', tilt = '12', view = '42', yaw = '0'] = process.argv.slice(2);
if (out !== '-') mkdirSync(out, { recursive: true });
// Distance du chasseur (négative : derrière le monstre) et instants photographiés.
const PLAN = {
  vouivre: { cleave: [10, 1300, 1600, 1850], bite: [9, 830, 950, 1650], gust: [5, 1210, 1350, 1550], dive: [18, 900, 3700, 3900], charge: [20, 1100, 1700, 2300], embers: [18, 960, 1650, 2300], breath: [15, 1500, 2100, 2800], rain: [14, 1010, 2350, 3400], fury: [12, 880, 1100, 1400] },
  behemoth: { slam: [18, 1360, 1480, 1700], tail: [-20, 1200, 1400, 1600], stomp: [10, 910, 1460, 2600], charge: [40, 1200, 1900, 2600] },
};
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false, hmr: false } });
await server.listen();
const browser = await chromium.launch();
let bad = 0;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', (e) => { bad++; console.error('ERREUR DE PAGE', e.message); });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => window.maquette3d, null, { timeout: 90_000 });
  for (const [foe, attacks] of Object.entries(PLAN)) {
    if (only && only !== foe) continue;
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
  }
} finally {
  await browser.close();
  await server.close();
}
process.exitCode = bad ? 1 : 0;
