// Le carnet de chasse dans la vraie page : fermé avant la victoire, ouvert après, films qui tournent, rien qui déborde, les 27 monstres en vue de revue.
// node tools/feuilleter.mjs [prefixe_captures]     (environ 30 s ; Playwright requis). Pour refaire les films : tools/carnet.mjs.
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { BOSSES } from '../shared/src/content/bosses.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'silent', server: { port: 0, strictPort: false, hmr: false } });
await web.listen();
const browser = await chromium.launch();
let failed = 0;

async function visit(name, options, all) {
  const say = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${name} : ${what}${detail === '' ? '' : ` : ${detail}`}`); };
  const page = await (await browser.newContext(options)).newPage();
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (e) => say('sans erreur', false, e.message));
  await page.addInitScript(() => {
    localStorage.setItem('sac', JSON.stringify({ v: 1, bag: {}, kills: { vouivre: 1 }, best: { vouivre: 300_000 }, taught: ['tout'] }));
    const draw = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => setTimeout(() => draw(f), 200); // sans carte graphique, la page ne répondrait plus
  });
  await page.goto(`${web.resolvedUrls.local[0]}?bourg=non${all ? '&carnet=tout' : ''}`, { timeout: 60_000 });
  await page.waitForFunction(() => window.maquette3d, null, { timeout: 60_000 });
  await page.evaluate(() => { document.getElementById('teach').hidden = true; });
  const pick = (id) => page.evaluate((id) => { document.querySelector(`#beasts [value=${id}]`).click(); return Boolean(document.querySelector('#beast [data-notes]')); }, id);
  const shown = () => page.evaluate(() => !document.getElementById('notes').hidden);
  const spill = () => page.evaluate(() => { const b = document.getElementById('notes-body'); return b.scrollWidth > b.clientWidth + 1 || [...document.querySelectorAll('#notes-head button')].some((e) => e.getBoundingClientRect().right > innerWidth); });
  const snap = async (what) => { if (shots) await page.screenshot({ path: `${shots}-${name}-${what}.png` }); };
  if (all) {
    const lines = await page.evaluate(() => [...document.querySelectorAll('#notes tbody [data-foe]')].map((b) => b.dataset.foe));
    say('la vue d’ensemble s’ouvre avec tous les monstres', lines.length === Object.keys(BOSSES).length && !(await spill()), lines.length);
    await snap('ensemble');
    const bad = [];
    for (const id of lines) {
      const cards = await page.evaluate(async (id) => {
        document.querySelector('#notes [data-do=all]')?.click();
        document.querySelector(`#notes tbody [data-foe=${id}]`).click();
        const url = document.querySelector('.film').style.backgroundImage.slice(5, -2);
        const image = new Image(); image.src = url; await image.decode().catch(() => {});
        return image.naturalWidth && document.querySelectorAll('.reels article').length;
      }, id);
      if (cards !== BOSSES[id].attacks.length || (await spill())) bad.push(`${id} ${cards}`);
    }
    say('chaque monstre montre toutes ses attaques, films chargés', !bad.length, bad.join(', '));
    await page.close();
    return;
  }
  say('jamais vaincu : son carnet est fermé', !(await pick('long')));
  say('vaincu une fois : son carnet est ouvert', await pick('vouivre'));
  await page.evaluate(() => document.querySelector('#beast [data-notes]').click());
  const seen = new Set();
  for (let i = 0; i < 8; i++) { seen.add(await page.evaluate(() => getComputedStyle(document.querySelector('.film')).backgroundPosition)); await page.waitForTimeout(170); }
  say('les films tournent', (await shown()) && seen.size > 2, `${seen.size} images vues`);
  say('rien ne déborde', !(await spill()));
  await snap('vouivre');
  await page.evaluate(() => document.querySelector('#notes [data-do=slow]').click());
  say('le ralenti triple la durée', await page.evaluate(() => { const [a] = document.querySelector('.film').getAnimations(); return a.effect.getTiming().duration > 3000; }));
  await page.keyboard.press('Escape');
  say('Échap ferme le carnet, et lui seul', !(await shown()) && await page.evaluate(() => !document.getElementById('menu').hidden && !document.getElementById('menu').inert));
  await page.close();
}
const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };
await Promise.all([visit('ordinateur', { viewport: { width: 1440, height: 860 } }), visit('téléphone', PHONE)]);
await Promise.all([visit('revue', { viewport: { width: 1280, height: 720 } }, true), visit('revue au téléphone', PHONE, true)]);
await browser.close();
await web.close();
console.log(failed ? `${failed} échec(s)` : 'tout est bon');
process.exit(failed ? 1 : 0);
