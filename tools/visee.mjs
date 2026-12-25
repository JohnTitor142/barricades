// L'arc touche-t-il ce que montre le viseur ? On vise avec la vraie souris, on tire, on regarde quelle partie est touchée.
//   node tools/visee.mjs [prefixe_captures]
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false } });
await web.listen();
const browser = await chromium.launch();
let failed = 0;
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${what}${detail === '' ? '' : ` : ${detail}`}`); };
const CASES = [ // partie visée, disque, distance, attaque figée (nom, instant), réglages de vue
  { name: 'tête', d: 14 }, { name: 'tête', d: 9 }, { name: 'tête', d: 24 }, { name: 'ailes', d: 14 }, { name: 'queue', d: 16, side: true },
  { name: 'tête', d: 14, attack: 'breath', at: 1400 }, { name: 'corps', d: 20, attack: 'dive', at: 1600, any: true },
];
try {
  await Promise.all([0, 1].map(async (k) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: shots ? 2 : 1 });
    page.on('pageerror', (e) => check('page sans erreur', false, e.message));
    await page.goto(web.resolvedUrls.local[0]);
    await page.waitForFunction(() => window.maquette3d && !document.getElementById('fight').disabled, null, { timeout: 45_000 });
    await page.click('#hunter [value=arc]');
    await page.click('#foe [value=vouivre]');
    await page.click('#train');
    await page.waitForFunction(() => document.pointerLockElement, null, { timeout: 5000 });
    for (const [i, c] of CASES.entries()) {
      if (i % 2 !== k) continue;
      const seen = await page.evaluate(async (c) => {
        const m = window.maquette3d;
        document.getElementById('auto').checked = false;
        m.stop(); // la page n'avance plus toute seule : on compte les ticks
        const T = 1000 / 60;
        m.play(null);
        if (c.side) m.place(-c.d, 0, 0, 0, 0); else m.place(0, c.d, 0, 0, 0);
        if (c.attack) { m.begin(c.attack); while (m.state().time < c.at) m.step(T); }
        // Tourne la souris jusqu'à ce que la partie soit au milieu de l'écran.
        const target = () => { const { balls, owners } = m.targets(); const all = balls.filter((_, j) => owners[j].name === c.name); return all[Math.floor(all.length / 2)]; };
        const { camera } = m.view;
        const wait = () => new Promise((ok) => requestAnimationFrame(ok));
        for (let j = 0; j < 90; j++) {
          camera.updateMatrixWorld();
          const b = target();
          const p = camera.position.clone().set(b.x, b.h, b.y).project(camera);
          if (Math.abs(p.x) < 0.004 && Math.abs(p.y) < 0.004) break;
          document.dispatchEvent(new MouseEvent('mousemove', { movementX: Math.max(-250, Math.min(250, p.x * 260)), movementY: Math.max(-250, Math.min(250, -p.y * 220)), bubbles: true }));
          m.view.follow(m.hero.pos, null, 400, camera.aspect);
          await wait();
        }
        return { sight: m.bowSight(), text: document.querySelector('#reticle span').textContent };
      }, c);
      const hit = await page.evaluate(async () => { // clic, relâché tout de suite ; la cible ne bouge plus
        const m = window.maquette3d;
        const n = m.struck.length;
        const before = m.sim.attack;
        const T = 1000 / 60;
        const { time, x, y, facing } = m.sim;
        document.getElementById('view').dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
        document.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); globalThis.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
        for (let j = 0; j < 90 && m.struck.length === n; j++) { m.step(T); Object.assign(m.sim, { x, y, facing, ...(before ? { time } : {}) }); }
        return { parts: m.struck.slice(n).map((s) => s.part), move: m.hero.h.move };
      });
      if (shots) await page.screenshot({ path: `${shots}-visee${i}.png` });
      check(`${c.name} à ${c.d} m${c.attack ? ` pendant « ${c.attack} »` : ''}`, (c.any ? hit.parts.length > 0 : hit.parts[0] === c.name) && seen.sight.metres !== null, `viseur à ${seen.sight.metres?.toFixed(1)} m, hauteur ${((seen.sight.pitch * 180) / Math.PI).toFixed(0)}°, touche ${hit.parts[0] ?? 'rien'} (${hit.move})`);
    }
  }));
} catch (e) {
  check('déroulé complet', false, e.message.split('\n')[0]);
} finally {
  await browser.close();
  await web.close();
}
console.log(failed ? `${failed} échec(s)` : 'tout est bon');
process.exitCode = failed ? 1 : 0;
