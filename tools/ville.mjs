// Visite automatique du bourg : marche au clavier jusqu'à la guilde, puis photographie chaque station et le plan.
// node tools/ville.mjs <dossier de sortie>   (environ 1 min)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2];
if (!out) throw new Error('usage : node tools/ville.mjs <dossier>');
mkdirSync(out, { recursive: true });
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false, hmr: false } });
await server.listen();
const browser = await chromium.launch();
let failed = false;
const check = (ok, what) => { console.log(ok ? 'ok ' : 'NON', what); failed ||= !ok; };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${server.resolvedUrls.local[0]}ville.html`);
  await page.waitForFunction(() => window.ville, null, { timeout: 25_000 });
  const place = () => page.evaluate(() => window.ville.place);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/arrivee.png` });
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.ville.place.z < 27, null, { timeout: 20_000 });
  await page.keyboard.up('KeyW');
  check((await place()).z < 27.1, 'Z (haut) : le chasseur avance vers la place');
  // Depuis le pied de l'escalier, tout droit : il monte et s'arrête au comptoir.
  await page.evaluate(() => window.ville.go(3.2, -16.5, 0));
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.ville.place.z < -36.2, null, { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyW');
  const end = await place();
  check(end.y === 3 && end.z > -37.2, `il monte l'escalier et bute sur le comptoir (z ${end.z.toFixed(1)}, hauteur ${end.y})`);
  check((await page.textContent('.town-card b')) === 'Comptoir de quête', 'la fiche du comptoir s’affiche');
  // Un habitant : il suit des yeux, salue une fois, et la fois suivante seulement si on est reparti loin.
  const folk = (i) => page.evaluate((i) => { const f = window.ville.folk[i]; const p = window.ville.place; const want = Math.atan2(p.x - f.root.position.x, p.z - f.root.position.z); return { waving: f.waving, off: Math.abs(Math.atan2(Math.sin(want - f.gaze), Math.cos(want - f.gaze))) }; }, i);
  const child = 11;
  await page.evaluate(() => { window.ville.go(0.4, 28.6, 0); window.ville.view.goal.yaw = 0.3; window.ville.view.goal.view = 18; });
  await page.waitForFunction((i) => window.ville.folk[i].waving, child, { timeout: 5000 }).catch(() => {});
  check((await folk(child)).waving, 'un habitant salue quand on approche');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/salut.png` });
  await page.evaluate(() => window.ville.go(-3, 27, 0));
  await page.waitForFunction((i) => !window.ville.folk[i].waving, child, { timeout: 15_000 }).catch(() => {}); // sans carte graphique, le temps du jeu ralentit
  const after = await folk(child);
  check(after.off < 0.15 && !after.waving, `il suit des yeux sans resaluer (écart ${after.off.toFixed(2)} rad)`);
  await page.evaluate(() => { window.ville.view.goal.view = 34; });
  const spots = { quetes: [3, -34, 3, 0], portail: [15.2, -34, 3, -20], forge: [-6, 21, 0, 60], coffre: [-4, 31, 0, 100], echoppe: [12.4, 21.6, 0, -80], taverne: [-10, -14, 0, 50], pont: [0.2, 3, 1.2, 15], berge: [-27.4, 12.6, 0.1, 170], faubourg: [-20, 41, 0, 200], hameau: [-41, -8, 0, 25], belvedere: [49, 26, 4, 75], moulin: [16, -9.6, 0, 190] };
  for (const [name, [x, z, y, yaw]] of Object.entries(spots)) {
    await page.evaluate(([x, z, y, yaw]) => { window.ville.go(x, z, y); window.ville.view.goal.yaw = (yaw * Math.PI) / 180; window.ville.look(4000); }, [x, z, y, yaw]);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/${name}.png` });
  }
  // La vue reste dégagée : promenade dans tout le bourg, la caméra ne doit presque jamais se coller au chasseur.
  const { lost, views } = await page.evaluate(() => {
    const { view, go, look } = window.ville;
    const far = [];
    for (const [x, z, y] of [[-20, 41, 0], [-41, -8, 0], [-43, -26, 0], [16, 41, 0], [31, 28, 0], [28, -14, 0], [-34, 29, 0], [49, 26, 4], [4, 30, 0], [35, -25, 0]]) for (let yaw = 0; yaw < 6; yaw += 0.785) {
      go(x, z, y);
      view.goal.yaw = view.now.yaw = yaw;
      far.push(look(4000));
    }
    return { lost: far.filter((v) => v.lost).length, views: far.map((v) => v.far).sort((a, b) => a - b) };
  });
  check(lost <= views.length * 0.1, `le chasseur n’est caché par un bâtiment que sous ${lost} angles sur ${views.length}`);
  const close = views.filter((d) => d < 8).length;
  check(close <= views.length * 0.1, `vue dégagée : ${close} angles sur ${views.length} à moins de 8 m, médiane ${views[views.length >> 1].toFixed(0)} m`);
  await page.evaluate(() => { window.ville.go(4, 30, 0); window.ville.showPlan(true); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/plan.png` });
  // Au doigt : le pouce gauche pousse vers le haut, il avance.
  const address = page.url();
  await page.close(); // sans carte graphique, deux scènes à la fois sont trop lentes
  const phone = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  phone.on('pageerror', (e) => errors.push(e.message));
  await phone.goto(address);
  await phone.waitForFunction(() => window.ville, null, { timeout: 25_000 });
  const from = await phone.evaluate(() => window.ville.place.z);
  const finger = await phone.context().newCDPSession(phone);
  const touch = (type, ...at) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y]) => ({ x, y })) });
  await touch('touchStart', [140, 280]);
  await touch('touchMove', [140, 220]);
  await phone.waitForFunction((z) => window.ville.place.z < z - 1, from, { timeout: 20_000 }).catch(() => {});
  await phone.screenshot({ path: `${out}/telephone.png` });
  await touch('touchEnd');
  check((await phone.evaluate(() => window.ville.place.z)) < from - 1, 'au doigt : le joystick le fait avancer');
  check(!errors.length, `aucune erreur dans la page ${errors.join(' ; ')}`);
} finally {
  await browser.close();
  await server.close();
}
process.exitCode = failed ? 1 : 0;
