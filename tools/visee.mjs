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
  { name: 'tête', d: 14 }, { name: 'tête', d: 9, shown: true }, { name: 'tête', d: 24 }, { name: 'ailes', d: 18 }, { name: 'queue', d: 16, side: true },
  { name: 'tête', d: 11 }, { name: 'tête', d: 60, far: true }, // trop loin : le viseur le dit et rien n'est touché
  { name: 'tête', d: 14, attack: 'breath', at: 1400 }, { name: 'corps', d: 20, attack: 'dive', at: 1200, any: true },
  // À 9 m, sa tête est au-dessus du chasseur : on vise d'un peu plus loin.
  // De près, tête dressée ou plongeante : la flèche touche ce qui est sous le viseur, quoi que ce soit.
  ...['snap', 'cleave', 'lash', 'bite', 'gust', 'pounce', 'hop', 'flip', 'dive', 'charge', 'embers', 'breath', 'rain'].flatMap((attack) => [12.5, 16].map((d) => ({ name: 'tête', d, attack, at: 180, shown: true }))),
];
try {
  await Promise.all([0, 1].map(async (k) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: shots ? 2 : 1 });
    await page.addInitScript(() => { localStorage.sac ??= '{"v":1,"xp":1100}'; }); // tous les monstres ouverts
    page.on('pageerror', (e) => check('page sans erreur', false, e.message));
    await page.goto(`${web.resolvedUrls.local[0]}?bourg=non`);
    await page.waitForFunction(() => window.maquette3d && !document.getElementById('fight').disabled, null, { timeout: 45_000 });
    await page.click('[data-tab=armes]'); await page.dblclick('#hunter [value=arc]');
    await page.click('#foe [value=vouivre]');
    await page.evaluate(() => { document.getElementById('train').addEventListener('click', () => { document.getElementById('auto').checked = false; }); }); // dès le début du combat : sinon il lance une attaque au hasard, et chaque passage teste une autre pose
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
        const target = () => { const { balls, owners } = m.targets(); const all = balls.filter((_, j) => owners[j].name === c.name); return c.name === 'ailes' ? all.toSorted((p, q) => q.r - p.r)[0] : all[Math.floor(all.length / 2)]; }; // le bout d'aile bouge de plus d'un mètre pendant le tir : on vise le gras
        const { camera } = m.view;
        const wait = () => new Promise((ok) => requestAnimationFrame(ok));
        // Chaque cas repart d'une vue à l'horizontale, face au monstre : sinon il hérite de celle du cas précédent.
        m.view.face(c.side ? 0 : -Math.PI / 2);
        m.view.goal.tilt = 5;
        for (let j = 0; j < 9; j++) m.view.follow(m.hero.pos, null, 400, camera.aspect);
        let centred = false;
        for (let j = 0; j < 160 && !centred; j++) {
          camera.updateMatrixWorld();
          const b = target();
          // Angles dans le repère de la caméra : la position à l'écran s'inverse quand la cible passe derrière elle.
          const p = camera.worldToLocal(camera.position.clone().set(b.x, b.h, b.y));
          const [right, up] = [Math.atan2(p.x, Math.hypot(p.y, p.z)), Math.atan2(p.y, -p.z)];
          centred = Math.abs(right) < 0.005 && Math.abs(up) < 0.005;
          if (centred) break;
          document.dispatchEvent(new MouseEvent('mousemove', { movementX: Math.max(-250, Math.min(250, right * 220)), movementY: Math.max(-60, Math.min(60, -up * 220)), bubbles: true }));
          m.view.follow(m.hero.pos, null, 400, camera.aspect);
        }
        await wait(); await wait(); // le texte du viseur se met à jour à l'image suivante
        // Ce qui est sous le viseur, calculé ici sans passer par bowSight : première boule devant le chasseur, au milieu de l'écran.
        const { balls, owners } = m.targets();
        const way = camera.getWorldDirection(camera.position.clone());
        let shown = null;
        balls.forEach((b, j) => {
          if ((b.x - m.hero.pos.x) * way.x + (b.y - m.hero.pos.z) * way.z < 0) return;
          const v = camera.position.clone().set(b.x, b.h, b.y).sub(camera.position);
          const along = v.dot(way);
          const miss = v.lengthSq() - along * along;
          if (miss > b.r * b.r || along < 0) return;
          const at = along - Math.sqrt(b.r * b.r - miss);
          if (!shown || at < shown.at) shown = { at, part: owners[j].name };
        });
        return { idle: !m.sim.attack, shown: shown?.part ?? null, centred, tilt: Math.round(m.view.now.tilt), sight: m.bowSight(), text: document.querySelector('#reticle span').textContent };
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
      check(`${c.name} à ${c.d} m${c.attack ? ` pendant « ${c.attack} »` : ''}`, (c.far ? !hit.parts.length && seen.text.includes('hors de portée') : !seen.text.includes('hors de portée') && (c.any ? hit.parts.length > 0 : hit.parts[0] === (c.shown ? seen.shown ?? hit.parts[0] : c.name))) && (c.attack || seen.idle) && seen.sight.metres !== null, `${seen.centred ? '' : 'cible jamais au milieu de l’écran, '}vue ${seen.tilt}°, viseur à ${seen.sight.metres?.toFixed(1)} m, hauteur ${((seen.sight.pitch * 180) / Math.PI).toFixed(0)}°, montre ${seen.shown ?? 'rien'}, touche ${hit.parts[0] ?? 'rien'} (${hit.move})`);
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
