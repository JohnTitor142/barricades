// L'écran d'équipement, les potions et les comptes, dans la vraie page avec un vrai serveur.   node tools/equipement.mjs [prefixe_captures]
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { createApp } from '../server/src/app.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const game = createApp('').listen(0);
await new Promise((ok) => game.once('listening', ok));
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'silent', server: { port: 0, strictPort: false, proxy: { '/api': `http://localhost:${game.address().port}` } } });
await web.listen();
const browser = await chromium.launch();
let failed = 0;
const same = (what, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${what} : ${JSON.stringify(got)}${ok ? '' : `, attendu ${JSON.stringify(want)}`}`); };
const BAG = { corne: 2, ecaille: 3 };

/** Un appareil : son navigateur, avec ce qu'il a déjà dans son sac. */
const device = async (name, bag) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: shots ? 2 : 1 });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => same(`${name} sans erreur`, e.message, ''));
  await page.route('**/ici-rien', (r) => r.fulfill({ contentType: 'text/html', body: '' }));
  if (bag) { await page.goto(`${web.resolvedUrls.local[0]}ici-rien`); await page.evaluate((bag) => localStorage.setItem('sac', JSON.stringify({ v: 1, bag, gold: 2000 })), bag); }
  await load(page);
  return page;
};
const load = async (page) => { await page.goto(`${web.resolvedUrls.local[0]}?bourg=non`, { timeout: 45_000 }); await page.waitForFunction(() => window.maquette3d && !document.getElementById('fight').disabled, null, { timeout: 45_000 }); if (await page.isVisible('#teach')) await page.click('#teach-close'); }; // première visite : « Plus tard »
const drag = async (page, from, shot) => {
  const [a, z] = [await page.locator(from).boundingBox(), await page.locator('#preview').boundingBox()];
  await page.mouse.move(a.x + 40, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(a.x + 60, a.y + 60, { steps: 4 });
  await page.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 6 });
  if (shot) await page.screenshot({ path: shot });
  await page.mouse.up();
};
const slots = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-slot]')].map((x) => [x.dataset.slot, x.getAttribute('aria-label').replace(',', '')])));
const save = (page) => page.evaluate(() => { const { save } = window.maquette3d.vault; return { bag: Object.fromEntries(Object.entries(save.bag).sort()), made: save.made, casque: save.worn.casque, weapon: save.weapon }; });
const earn = (page, bag) => page.evaluate((bag) => { const { vault } = window.maquette3d; const s = vault.save; vault.save = { ...s, bag: Object.fromEntries([...new Set([...Object.keys(s.bag), ...Object.keys(bag)])].map((k) => [k, (s.bag[k] ?? 0) + (bag[k] ?? 0)])) }; }, bag);
const synced = (page) => page.waitForFunction(() => { const k = JSON.parse(localStorage.getItem('compte')); return k?.token && JSON.stringify(k.base) === JSON.stringify(k.save) && !window.maquette3d.vault.offline; }, null, { timeout: 5000 });
const sign = async (page, act, password) => { await page.click(`#account [data-act=${act}]`); await page.fill('#account [name=name]', 'Testeur'); await page.fill('#account [name=password]', password); await page.click('#account [type=submit]'); };

try {
  const one = await device('appareil 1', BAG);
  // Rien ne bouge quand un objet passe à l'essai : chaque case garde sa place et sa taille, quel que soit l'objet.
  const frame = () => one.evaluate(() => ['#doll', '#preview', '#stats', '#stash', ...['casque', 'plastron', 'bottes', 'arme', 'anneau', 'amulette'].map((s) => `[data-slot=${s}]`)].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [q, ...[r.x, r.y, r.width, r.height].map(Math.round)].join(' '); }));
  const still = await frame();
  await one.click('[data-tab=armure]');
  await drag(one, '#gear [value=vouivre_bottes]', shots && `${shots}-glisser.png`);
  await one.click('[data-tab=armes]');
  await drag(one, '#hunter [value=lance]');
  same('glisser sur le chasseur : bottes à l’essai et lance', await slots(one), { casque: 'Capuche de cuir', plastron: 'Veste de cuir', bottes: 'Grèves ailées à l’essai', arme: 'Lance du rempart', anneau: 'Pas d’anneau', amulette: 'Pas d’amulette' });
  same('à l’essai : aucune case ne bouge', await frame(), still);
  same('emplacements : l’image seule', (await one.locator('#doll .slot').allInnerTexts()).join('').trim(), '');
  await one.hover('[data-slot=bottes]');
  same('survol : image, titre, stats, et rien à cliquer', await one.evaluate(() => { const t = document.getElementById('tip'); return [t.hidden, t.querySelectorAll('.photo .ico').length, t.querySelector('h3').textContent, t.querySelector('.force').textContent.startsWith('Défense 4'), t.querySelectorAll('button').length]; }), [false, 1, 'Grèves ailées', true, 0]);
  if (shots) await one.screenshot({ path: `${shots}-survol.png` });
  await one.mouse.move(640, 20);
  same('curseur parti : panneau fermé', await one.locator('#tip').isHidden(), true);
  if (shots) { await one.waitForTimeout(600); await one.screenshot({ path: `${shots}-armes.png` }); }
  await one.click('[data-tab=armure]');
  await one.mouse.move(700, 160); await one.mouse.down(); await one.mouse.move(900, 300, { steps: 4 }); await one.mouse.up();
  same('lâcher à côté : rien ne change', (await slots(one)).plastron, 'Veste de cuir');
  await one.click('#gear [value=vouivre_casque]');
  same('un clic montre la fiche, sans rien équiper', [await one.textContent('#card h3'), (await slots(one)).casque], ['Heaume à cornes', 'Capuche de cuir']);
  await one.click('#card [data-act=forge]');
  same('fabriqué et enfilé', await save(one), { bag: { ecaille: 1 }, made: ['vouivre_casque'], casque: 'vouivre_casque', weapon: 'lance' });

  // Aucune fiche ne dépasse, et passer de l'une à l'autre ne déplace rien.
  const cards = await one.evaluate(() => { const bad = []; const sheet = document.getElementById('sheet'); const tall = sheet.offsetHeight; for (const tab of ['armes', 'accessoires', 'materiaux', 'armure']) { document.querySelector(`[data-tab=${tab}]`).click(); for (const id of [...document.querySelectorAll(`#tab-${tab} .cell`)].map((x) => x.value)) { document.querySelector(`#tab-${tab} [value=${id}]`).click(); const c = document.getElementById('card'); if (c.scrollHeight > c.clientHeight || sheet.offsetHeight !== tall) bad.push([id, c.scrollHeight, sheet.offsetHeight - tall]); } } return bad; });
  same('parcourir toutes les fiches : rien ne dépasse, rien ne bouge', cards, []);

  // Une panoplie et un accessoire à l'essai : on les voit, et ils comptent à l'entraînement seulement.
  await one.click('#gear [value=astre_casque]');
  await one.click('#card [data-act=set]');
  await one.click('[data-tab=accessoires]');
  await one.dblclick('#trinkets [value=vie_astre]');
  await one.dblclick('#trinkets [value=force_astre]');
  same('tout à l’essai : aucune case ne bouge', await frame(), still);
  if (shots) { await one.waitForTimeout(600); await one.screenshot({ path: `${shots}-accessoires.png` }); }
  const gear = () => one.evaluate(() => { const { hero } = window.maquette3d; const on = {}; hero.root.traverse((o) => { if (o.userData.id) on[o.name] = o.userData.id; }); return [on, hero.h.kit.spells.length, Math.round(hero.h.kit.power * 1000), hero.h.kit.heal]; });
  const go = async (button, read) => { await one.click(button); const seen = await read(); await one.evaluate(() => { window.maquette3d.stop(); document.exitPointerLock(); document.getElementById('menu').hidden = false; }); return seen; };
  same('entraînement : la panoplie et les accessoires à l’essai', await go('#train', gear), [{ arme: 'lance', casque: 'astre_casque', plastron: 'astre_plastron', bottes: 'astre_bottes' }, 3, Math.round(1.03 ** 3 * 1.06 * 1.1 * 1000), 1.6]);
  same('vrai combat : ce qu’il possède', await go('#fight', gear), [{ arme: 'lance', casque: 'vouivre_casque', plastron: 'cuir_plastron', bottes: 'cuir_bottes' }, 1, 1000, 1]);
  await one.click('#trinkets [value=vie_astre]');
  await one.click('#card [data-act=try]');
  same('fin de l’essai d’une amulette : l’emplacement est vide', (await slots(one)).amulette, 'Pas d’amulette');

  // Une arme plus forte : fabriquée, elle sert au combat ; à l'essai, seulement à l'entraînement. Même type d'arme, donc mêmes coups.
  const hand = () => one.evaluate(() => { const { hero, vault } = window.maquette3d; return [hero.weapon.id, hero.h.kit.power, vault.save.weapon]; });
  const smith = await device('arsenal', { cuir: 6 });
  await smith.click('#hunter [value=epee_behemoth]');
  await smith.click('#card [data-act=forge]');
  same('arme fabriquée : payée et en main', await save(smith), { bag: { cuir: 1 }, made: ['epee_behemoth'], casque: 'cuir_casque', weapon: 'epee_behemoth' });
  await smith.click('[data-tab=accessoires]');
  await smith.click('#trinkets [value=souffle]');
  await smith.click('#card [data-act=forge]');
  same('anneau fabriqué et au doigt', [(await slots(smith)).anneau, (await save(smith)).bag], ['Anneau du marcheur', {}]);
  await smith.click('#card [data-act=off]');
  same('anneau retiré, mais gardé', [(await slots(smith)).anneau, await smith.locator('#trinkets [value=souffle]').getAttribute('data-state')], ['Pas d’anneau', 'à toi']);
  if (shots) { await smith.click('[data-tab=armure]'); await smith.click('#gear [value=vouivre_bottes]'); await smith.waitForTimeout(400); await smith.screenshot({ path: `${shots}-fiche.png` }); }
  await smith.context().close();
  await one.click('[data-tab=armes]');
  await one.click('#hunter [value=arc_astre]');
  same('matériaux absents : on peut essayer', await one.locator('#card [data-act]').evaluateAll((all) => all.map((b) => b.firstChild.textContent)), ['Fabriquer', 'Essayer']);
  await one.dblclick('#hunter [value=arc_astre]');
  same('double clic : à l’essai', (await slots(one)).arme, 'Croissant noir à l’essai');
  same('entraînement : l’arme à l’essai', (await go('#train', hand)).with(1, 0), ['arc', 0, 'lance']);
  same('vrai combat : l’arme qu’il possède', await go('#fight', hand), ['lance', 1, 'lance']);
  await one.click('#card [data-act=try]');
  same('fin de l’essai', (await slots(one)).arme, 'Lance du rempart');

  // Potions, au clavier, en plein combat : l'arme se range, il boit, la vie remonte.
  await one.click('#foe [value=vouivre]');
  await one.click('#fight');
  const sip = (key, hp) => one.evaluate(([key, hp]) => {
    const m = window.maquette3d;
    m.stop();
    document.getElementById('auto').checked = false;
    m.place(0, 30, 0, 0, 0);
    Object.assign(m.hero.h, { hp, drawn: true });
    dispatchEvent(new KeyboardEvent('keydown', { code: key }));
    const seen = new Set();
    for (let i = 0; i < 200; i++) { m.step(1000 / 60); seen.add(m.hero.h.action); }
    m.advance(16);
    return [m.hero.h.hp, m.hero.h.drawn, [...seen], [...document.querySelectorAll('#flasks b')].map((x) => x.textContent)];
  }, [key, hp]);
  same('petite potion : +20', await sip('Digit1', 40), [60, false, ['sheathe', 'drink', 'idle'], ['9', '10']]);
  same('grande potion : +35', await sip('Digit2', 40), [75, false, ['sheathe', 'drink', 'idle'], ['10', '9']]);
  same('en pleine forme : pas de gâchis', await sip('Digit2', 100), [100, true, ['idle'], ['10', '10']]);

  await load(one);
  await sign(one, 'register', 'mot-de-passe');
  await synced(one);
  same('compte créé : il reprend tout, et l’arme aussi', await save(one), { bag: { ecaille: 1 }, made: ['vouivre_casque'], casque: 'vouivre_casque', weapon: 'lance' });
  same('l’invité, lui, n’a plus rien', await one.evaluate(() => localStorage.getItem('sac')), null);
  if (shots) await one.screenshot({ path: `${shots}-compte.png` });

  const two = await device('appareil 2');
  await sign(two, 'login', 'mauvais-mot');
  await two.waitForFunction(() => document.querySelector('#account small')?.textContent.includes('incorrect'));
  same('mauvais mot de passe : refusé', await two.evaluate(() => window.maquette3d.vault.name), null);
  await two.fill('#account [name=password]', 'mot-de-passe');
  await two.click('#account [type=submit]');
  await synced(two);
  same('autre appareil : tout est là', await save(two), await save(one));

  await one.route('**/api/**', (r) => r.abort()); // coupure
  await earn(one, { cuir: 3 });
  await earn(two, { corne: 2 });
  await synced(two);
  await one.waitForFunction(() => document.getElementById('account').textContent.includes('injoignable'));
  same('coupure : le gain reste ici', (await save(one)).bag, { cuir: 3, ecaille: 1 });
  let refused = false;
  await one.click('#account [data-act=logout]');
  await one.waitForFunction(() => document.getElementById('account').textContent.includes('pas encore envoyés')).then(() => { refused = true; });
  same('se déconnecter avec des gains non envoyés : refusé', refused, true);
  await one.unroute('**/api/**');
  await one.evaluate(() => dispatchEvent(new Event('online')));
  await synced(one);
  await load(two);
  await two.waitForFunction(() => window.maquette3d.vault.save.bag.cuir);
  same('les gains des deux appareils sont réunis', [(await save(one)).bag, (await save(two)).bag], [{ corne: 2, cuir: 3, ecaille: 1 }, { corne: 2, cuir: 3, ecaille: 1 }]);

  await two.click('#account [data-act=logout]');
  await two.waitForFunction(() => window.maquette3d.vault.name === null);
  same('déconnecté : invité, sans rien', await save(two), { bag: {}, made: [], casque: 'cuir_casque', weapon: 'epee' });

  // Session fermée ailleurs : on redemande le mot de passe, sans rien perdre.
  await one.evaluate(() => { const k = JSON.parse(localStorage.getItem('compte')); return fetch('/api/logout', { method: 'POST', headers: { authorization: `Bearer ${k.token}` } }); });
  await earn(one, { aiguillon: 1 });
  await one.waitForFunction(() => document.getElementById('account').textContent.includes('expirée'));
  await one.fill('#account [name=password]', 'mot-de-passe');
  await one.click('#account [type=submit]');
  await synced(one);
  same('session expirée puis reconnecté : rien de perdu', (await save(one)).bag, { aiguillon: 1, corne: 2, cuir: 3, ecaille: 1 });
} catch (e) { failed++; console.log('NON déroulé complet :', e.message.split('\n')[0]); } finally {
  await browser.close();
  await web.close();
  game.close();
}
console.log(failed ? `${failed} échec(s)` : 'tout est bon');
process.exit(failed ? 1 : 0);
