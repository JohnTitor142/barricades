// La caméra est-elle fluide ? Et la souris la tourne-t-elle comme prévu ?   node tools/camera.mjs [prefixe_captures]
// Fluidité : une dalle du décor doit défiler régulièrement à l'écran pendant un sprint, sur un écran à 60 puis 144 images par
// seconde. On mesure l'à-coup : de combien de pixels d'écran sa vitesse change d'une image à la suivante.
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false } });
await web.listen();
const browser = await chromium.launch();
let failed = 0;
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${what}${detail === '' ? '' : ` : ${detail}`}`); };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => check('page sans erreur', false, e.message));
  await page.goto(`${web.resolvedUrls.local[0]}?bourg=non`);
  await page.waitForFunction(() => window.maquette3d && !document.getElementById('fight').disabled, null, { timeout: 45_000 });
  if (await page.isVisible('#teach')) await page.click('#teach-close'); // première visite : « Plus tard »

  await page.click('#train');
  await page.waitForFunction(() => document.pointerLockElement, null, { timeout: 5000 }).then(() => check('la souris est prise au début du combat', true), () => check('la souris est prise au début du combat', false));
  await page.evaluate(() => { document.getElementById('auto').checked = false; });
  // Le monstre reste calme : renversé au mauvais moment, le chasseur fausserait les mesures de vue, de marche et de frappe.
  await page.evaluate(() => Object.assign(window.maquette3d.sim, { attack: null, cooldown: 1e9, eager: null }));
  await page.waitForFunction(() => window.maquette3d.hero.h.action === 'idle', null, { timeout: 5000 });
  const look = () => page.evaluate(() => { const { goal, ahead } = window.maquette3d.view; return { ...goal, ahead }; });
  const turn = (dx, dy) => page.evaluate(([movementX, movementY]) => document.dispatchEvent(new MouseEvent('mousemove', { movementX, movementY, bubbles: true })), [dx, dy]);
  const a = await look();
  check('au début, la vue est tournée vers le monstre', await page.evaluate(() => { const m = window.maquette3d; const to = m.boss().clone().sub(m.hero.pos); return Math.cos(Math.atan2(to.z, to.x) - m.view.ahead) > 0.99; }));
  await turn(200, 0);
  const b = await look();
  // Droite de l'écran = angle qui augmente dans shared/ (x vers la droite, y vers le bas).
  check('souris à droite : la vue tourne à droite', Math.sin(b.ahead - a.ahead) > 0.3, `${Math.round(((b.ahead - a.ahead) * 180) / Math.PI)}°`);
  await turn(0, 5000); await turn(0, 5000);
  const c = await look();
  for (let i = 0; i < 5; i++) await turn(0, -5000);
  const d = await look();
  check('haut et bas : inclinaison bornée', c.tilt > b.tilt && c.tilt === 78 && d.tilt === -62, `${Math.round(c.tilt)}° puis ${Math.round(d.tilt)}°`);
  await page.waitForTimeout(700);
  const low = await page.evaluate(() => { const { camera } = window.maquette3d.view; camera.updateMatrixWorld(); return { height: camera.position.y, up: -camera.matrixWorld.elements[9], away: camera.position.distanceTo(window.maquette3d.hero.pos) }; });
  check('elle regarde vers le ciel sans passer sous le sol', low.up > 0.5 && low.height >= 0.49, `${low.height.toFixed(2)} m de haut, à ${low.away.toFixed(1)} m du chasseur`);
  if (shots) await page.screenshot({ path: `${shots}-ciel.png` });
  await turn(0, 200); await turn(0, 100);
  await page.mouse.wheel(0, 300);
  await page.waitForFunction((v) => window.maquette3d.view.goal.view > v, d.view, { timeout: 2000 }).then(() => check('molette : la vue recule', true), () => check('molette : la vue recule', false));

  // Avancer et frapper vont droit devant.
  const moved = await page.evaluate(async () => {
    const m = window.maquette3d;
    const from = m.hero.pos.clone();
    m.keys.add('KeyW');
    await new Promise((ok) => setTimeout(ok, 700));
    m.keys.delete('KeyW');
    const go = m.hero.pos.clone().sub(from);
    return { angle: Math.atan2(go.z, go.x), ahead: m.view.ahead, metres: go.length() };
  });
  check('Z : il avance droit devant', moved.metres > 0.5 && Math.cos(moved.angle - moved.ahead) > 0.99, `${moved.metres.toFixed(1)} m`);
  await page.mouse.down();
  const cut = await page.waitForFunction(() => { // lu pendant le coup : une fois fini, il est trop tard
    const { hero, view } = window.maquette3d;
    return hero.h.action === 'attack' && hero.h.t > 5 && { off: Math.cos(hero.h.facing - view.ahead) };
  }, null, { timeout: 4000 }).then((h) => h.jsonValue(), () => null);
  await page.mouse.up();
  check('clic : il frappe droit devant', cut?.off > 0.99, cut ? `cosinus ${cut.off.toFixed(3)}` : 'aucun coup');
  if (shots) await page.screenshot({ path: `${shots}-libre.png` });

  await page.keyboard.press('Tab');
  await page.waitForFunction(() => !document.pointerLockElement, null, { timeout: 2000 }).catch(() => {});
  check('Tab : souris libérée, le combat continue', await page.evaluate(() => !document.pointerLockElement && document.getElementById('menu').hidden));
  await page.mouse.click(700, 300);
  await page.waitForFunction(() => document.pointerLockElement, null, { timeout: 3000 }).then(() => check('clic dans l’image : souris reprise', true), () => check('clic dans l’image : souris reprise', false));
  await page.evaluate(() => document.exitPointerLock()); // ce que fait Échap
  await page.waitForFunction(() => !document.getElementById('menu').hidden, null, { timeout: 2000 }).then(() => check('Échap : menu', true), () => check('Échap : menu', false));

  // L'ancienne visée.
  await page.selectOption('#camera', 'fixe');
  await page.click('#resume');
  const still = await look();
  await page.mouse.move(1100, 360);
  await page.waitForTimeout(600);
  const old = await page.evaluate(() => ({ locked: Boolean(document.pointerLockElement), facing: window.maquette3d.hero.h.facing, yaw: window.maquette3d.view.goal.yaw }));
  check('vue fixe : le curseur vise, la vue ne bouge pas', !old.locked && Math.abs(old.yaw - still.yaw) < 1e-6, `capturée ${old.locked}, écart ${(old.yaw - still.yaw).toFixed(3)}`);
  await page.keyboard.press('Escape');

  for (const camera of ['libre', 'fixe']) {
    for (const hz of [60, 144]) {
      const jerk = await page.evaluate(({ hz, camera }) => {
        const m = window.maquette3d;
        document.getElementById('camera').value = camera;
        m.stop();
        m.choose('vouivre');
        document.getElementById('auto').checked = false;
        m.play({ mx: 1, my: 0.35, sprint: true });
        const canvas = document.getElementById('view');
        const spot = m.hero.pos.clone();
        const track = [];
        // Un vrai écran n'est jamais exactement à 60 : les images tombent un peu avant ou après les pas des règles.
        for (let i = 0; i < 2 * hz; i++) {
          m.advance((1000 / hz) * (1 + 0.04 * Math.sin(i * 1.7)));
          const p = spot.clone().project(m.view.camera);
          const box = canvas.getBoundingClientRect();
          track.push([box.left + ((p.x + 1) / 2) * box.width, box.top + ((1 - p.y) / 2) * box.height]);
        }
        const steps = track.slice(hz / 2).map(([x, y], i, all) => (i > 1 ? Math.hypot(x - 2 * all[i - 1][0] + all[i - 2][0], y - 2 * all[i - 1][1] + all[i - 2][1]) : 0)).sort((p, q) => p - q);
        const speed = Math.hypot(track.at(-1)[0] - track[hz / 2][0], track.at(-1)[1] - track[hz / 2][1]) / (track.length - hz / 2);
        return { most: steps[Math.floor(steps.length * 0.95)], speed };
      }, { hz, camera });
      check(`défilement régulier, vue ${camera}, écran à ${hz} Hz`, jerk.most < 1.2, `à-coup ${jerk.most.toFixed(2)} pixel(s) pour ${jerk.speed.toFixed(1)} par image`);
    }
  }
} catch (e) {
  check('déroulé complet', false, e.message.split('\n')[0]);
} finally {
  await browser.close();
  await web.close();
}
console.log(failed ? `${failed} échec(s)` : 'tout est bon');
process.exit(failed ? 1 : 0);
