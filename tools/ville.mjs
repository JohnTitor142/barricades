// Visite automatique du bourg : marche au clavier jusqu'à la guilde, puis photographie chaque station et le plan.
// node tools/ville.mjs <dossier de sortie>   (environ 30 s)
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
  await page.waitForFunction(() => window.ville.place.z < 20, null, { timeout: 20_000 });
  await page.keyboard.up('KeyW');
  check((await place()).z < 20, 'Z (haut) : le chasseur avance vers la place');
  // Depuis le pied de l'escalier, tout droit : il monte et s'arrête au comptoir.
  await page.evaluate(() => window.ville.go(0, -9, 0));
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.ville.place.z < -24.8, null, { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyW');
  const end = await place();
  check(end.y === 3 && end.z > -25.6, `il monte l'escalier et bute sur le comptoir (z ${end.z.toFixed(1)}, hauteur ${end.y})`);
  check((await page.textContent('#card-name')) === 'Comptoir de quête', 'la fiche du comptoir s’affiche');
  const spots = { quetes: [0, -22, 3, 0], portail: [13.5, -27, 3, 0], primes: [-13.5, -27.5, 3, 0], forge: [-6, -8, 0, 90], coffre: [-8, 9, 0, 90], echoppe: [7.5, 8.5, 0, -90], taverne: [8, -8, 0, -90], jardin: [-25, 9, 0, 60], belvedere: [36, 6, 4, 60] };
  for (const [name, [x, z, y, yaw]] of Object.entries(spots)) {
    await page.evaluate(([x, z, y, yaw]) => { window.ville.go(x, z, y); window.ville.view.goal.yaw = (yaw * Math.PI) / 180; }, [x, z, y, yaw]);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/${name}.png` });
  }
  await page.evaluate(() => { window.ville.go(0, 8, 0); window.ville.showPlan(true); });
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
