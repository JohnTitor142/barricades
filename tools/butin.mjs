// Le butin, dans la vraie page : gagné quand il faut, jamais deux fois, gardé après rechargement.   node tools/butin.mjs [prefixe_captures]
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { BOSSES } from '../shared/src/content/bosses.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false } });
await web.listen();
const browser = await chromium.launch();
let failed = 0;
const same = (what, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${what} : ${JSON.stringify(got)}${ok ? '' : `, attendu ${JSON.stringify(want)}`}`); };
const ready = async (page) => { await page.goto(`${web.resolvedUrls.local[0]}?bourg=non`); await page.waitForFunction(() => window.maquette3d && !document.getElementById('fight').disabled, null, { timeout: 45_000 }); if (await page.isVisible('#teach')) await page.click('#teach-close'); }; // première visite : « Plus tard »
const bag = (page) => page.evaluate(() => window.maquette3d.bag);
const start = async (page, button, foe = 'vouivre') => { await page.click(`#foe [value=${foe}]`); await page.click(button); await page.evaluate(() => { document.getElementById('auto').checked = false; window.maquette3d.stop(); }); };
const snap = (page, part) => page.evaluate((part) => { const m = window.maquette3d; m.sim.wear[part] = 1; for (let i = 0; i < 5; i++) m.step(1000 / 60); }, part);
/** Il ne lui reste qu'un point de vie : un vrai coup d'épée le termine. */
const kill = (page) => page.evaluate(() => {
  const m = window.maquette3d;
  m.place(0, 5, 0, 0, 0);
  Object.assign(m.sim, { hp: 1, attack: null, cooldown: 1e5 }); // sans attaque en cours : une charge l'emmènerait hors de portée
  const seen = [];
  for (let i = 0; i < 300 && !m.state().over; i++) { m.play({ aim: -Math.PI / 2, left: i % 20 === 0 }); m.step(1000 / 60); if (i % 30 === 0) seen.push([m.hero.h.action, m.hero.h.move, m.hero.h.hp, m.state().attack, m.sim.hp, m.sim.stagger.left | 0, m.hero.pos.x.toFixed(1), m.hero.pos.z.toFixed(1), m.sim.x.toFixed(1), m.sim.y.toFixed(1)].join(' ')); }
  m.play(null);
  return m.state().over ?? seen.join(' | ');
});
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: shots ? 2 : 1 });
  await context.addInitScript(() => { try { localStorage.sac ??= '{"v":1,"xp":1100}'; } catch { /* stockage refusé */ } }); // tous les monstres ouverts
  await Promise.all([(async () => {
    const page = await context.newPage();
    page.on('pageerror', (e) => same('page sans erreur', e.message, ''));
    await ready(page);
    same('au départ, le sac est vide', await bag(page), {});
    await start(page, '#fight');
    await snap(page, 'queue');
    same('queue tranchée : payée tout de suite', await bag(page), { aiguillon: 1 });
    await snap(page, 'tête');
    if (shots) { await page.evaluate(() => window.maquette3d.advance(16)); await page.waitForTimeout(600); await page.screenshot({ path: `${shots}-combat.png` }); }
    await snap(page, 'queue');
    same('jamais deux fois', await bag(page), { aiguillon: 1, corne: 2 });
    same('un vrai coup le termine', await kill(page), 'won');
    same('victoire : les écailles en plus', await bag(page), { aiguillon: 1, corne: 2, ecaille: 3 });
    await page.evaluate(() => { const m = window.maquette3d; m.keys.add('KeyG'); for (let i = 0; i < 70; i++) m.step(1000 / 60); m.keys.delete('KeyG'); }); // rien à dépecer ici : tools/chasse.mjs s'en charge
    await page.waitForFunction(() => !document.getElementById('report').hidden, null, { timeout: 8000 });
    await page.click('#report-close');
    same('le menu montre ce que ce combat a donné', await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#satchel .cell')].filter((d) => d.querySelector('em')).map((d) => [d.value, d.querySelector('em').textContent]))), { corne: '+2', aiguillon: '+1', ecaille: '+3' });
    if (shots) await page.screenshot({ path: `${shots}-menu.png` });

    await start(page, '#train');
    await snap(page, 'ailes');
    await kill(page);
    same('entraînement : rien', await bag(page), { aiguillon: 1, corne: 2, ecaille: 3 });

    await ready(page);
    same('page rechargée : tout est là', await bag(page), { aiguillon: 1, corne: 2, ecaille: 3 });
    await start(page, '#fight');
    await snap(page, 'ailes');
    const lost = await page.evaluate(() => { const m = window.maquette3d; m.begin('bite'); for (let i = 0; i < 20_000 && !m.state().over; i++) { if (m.hero.h.action !== 'dead') m.hero.h.hp = Math.min(m.hero.h.hp, 1); if (!m.state().attack) { m.place(0, 9, 0, 0, 0); m.begin('bite'); } m.play({}); m.step(1000 / 60); } m.play(null); return m.state().over; });
    same('combat perdu', lost, 'lost');
    same('défaite : la partie cassée reste acquise', await bag(page), { aiguillon: 1, corne: 2, ecaille: 3, membrane: 2 });

    // Fabriquer : rouge tant qu'il manque quelque chose, puis on la porte, elle donne son sort et perd le bonus du cuir.
    const gear = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#gear .cell')].map((x) => [x.value, x.dataset.state])));
    const kit = () => page.evaluate(() => { const { h } = window.maquette3d.hero; return [...h.kit.spells, h.kit.stamina, [...document.querySelectorAll('#spells .spell')].filter((x) => !x.hidden).length]; });
    const reopen = async () => { await page.evaluate(() => { document.getElementById('menu').hidden = false; }); };
    await page.waitForFunction(() => !document.getElementById('report').hidden, null, { timeout: 8000 });
    await page.click('#report-close');
    same('ce qu’on peut fabriquer', await gear(), Object.fromEntries(['casque', 'plastron', 'bottes'].flatMap((s) => [[`cuir_${s}`, 'porté'], [`behemoth_${s}`, 'manque'], [`vouivre_${s}`, s === 'casque' ? 'à fabriquer' : 'manque'], [`long_${s}`, 'manque'], [`astre_${s}`, 'manque']])));
    await page.click('[data-tab=armure]');
    if (shots) { await page.locator('#gear').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${shots}-armure.png` }); }
    await start(page, '#fight');
    await page.evaluate(() => window.maquette3d.advance(16));
    same('en cuir : aucun sort, 90 d’endurance, rien à l’écran', await kit(), [90, 0]);
    await reopen();
    await page.click('#gear [value=vouivre_casque]');
    await page.click('#card [data-act=forge]');
    same('heaume fabriqué : payé et porté', [await bag(page), (await gear()).vouivre_casque], [{ aiguillon: 1, ecaille: 1, membrane: 2 }, 'porté']);
    await start(page, '#fight');
    await page.evaluate(() => window.maquette3d.advance(16));
    same('au combat suivant : son sort, sans le bonus', await kit(), ['casque', 80, 1]);
    await reopen();
    await page.click('#card [data-act=set]');
    await start(page, '#train');
    await page.evaluate(() => window.maquette3d.advance(16));
    same('entraînement : tous les sorts à l’essai', await kit(), ['casque', 'plastron', 'bottes', 80, 3]);
    await reopen();
    await start(page, '#fight');
    await page.evaluate(() => window.maquette3d.advance(16));
    same('en vrai combat, les essais ne comptent pas', await kit(), ['casque', 80, 1]);
    await ready(page);
    same('page rechargée : il le porte toujours', (await gear()).vouivre_casque, 'porté');
    await page.click('[data-tab=armure]');
    await page.dblclick('#gear [value=cuir_casque]');
    same('on peut remettre le cuir', [(await gear()).cuir_casque, (await gear()).vouivre_casque], ['porté', 'à toi']);
  })(), (async () => { // sauvegarde abîmée, puis refusée par le navigateur
    for (const [what, script] of [['abîmée', () => { if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.setItem('sac', '{"v":1,"bag":{"corne"'); } }], ['refusée', () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('interdit'); } }); }]]) {
      const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
      page.on('pageerror', (e) => same(`sauvegarde ${what} : page sans erreur`, e.message, ''));
      await page.addInitScript(script);
      await ready(page);
      await start(page, '#fight', 'cocatrix'); // sans sauvegarde, retour au niveau 1
      await snap(page, 'tête');
      same(`sauvegarde ${what} : on joue et on gagne quand même`, await bag(page), BOSSES.cocatrix.parts[0].gives);
      same(`sauvegarde ${what} : prévenu si rien ne sera gardé`, await page.evaluate(() => !document.getElementById('unsaved').hidden), what === 'refusée');
    }
  })()]);
} catch (e) {
  failed++;
  console.log('NON déroulé complet :', e.message.split('\n')[0]);
} finally {
  await browser.close();
  await web.close();
}
console.log(failed ? `${failed} échec(s)` : 'tout est bon');
process.exitCode = failed ? 1 : 0;
