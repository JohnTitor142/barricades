// Les menus des lieux du bourg, dans le vrai jeu, sur ordinateur puis sur deux tailles de téléphone : ce que chaque lieu montre et cache.
// node tools/lieux.mjs [prefixe_captures]     (environ 1 min ; Playwright requis)
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { BOURG } from '../shared/src/content/bourg.ts';
import { ARMS } from '../shared/src/content/arsenal.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'silent', server: { port: 0, strictPort: false, hmr: false } });
await web.listen();
const browser = await chromium.launch();
let failed = 0;
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${what}${detail === '' ? '' : ` : ${detail}`}`); };
const cost = ARMS.lames_vouivre.cost;

/** Tout se joue sur la même page : `name` nomme la taille d'écran. */
async function visit(name, options) {
  const page = await (await browser.newContext(options)).newPage();
  const say = (what, ok, detail) => check(`${name} : ${what}`, ok, detail);
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => say('sans erreur', false, e.message));
  await page.addInitScript((bag) => {
    localStorage.setItem('sac', JSON.stringify({ v: 1, bag: { ...bag, minotaure_corne: 3 }, orders: { day: Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000), list: ['minotaure_corne', 'crapaud_nenuphar', 'cuir', 'cocatrix_crete', 'crapaud_pustule', 'minotaure_hache'], done: [], swaps: 0 }, made: ['vouivre_casque'], worn: {}, xp: 0, gold: 230, taught: ['vu'], food: { rouge: 3, carapace: 1 } }));
    const draw = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => setTimeout(() => draw(f), 150); // sans carte graphique, la page ne répondrait plus
  }, cost);
  await page.goto(web.resolvedUrls.local[0], { timeout: 60_000 });
  await page.waitForFunction(() => window.maquette3d && !document.getElementById('create').disabled, null, { timeout: 60_000 });
  const press = (what) => (options.hasTouch ? page.tap(what) : page.click(what)); // un clic de souris rangerait les commandes tactiles
  const until = (what, arg) => page.waitForFunction(what, arg).then(() => true, () => false);
  const snap = async (what) => { if (shots) await page.screenshot({ path: `${shots}-${name}-${what}.png` }); };
  /** Ce qui se voit, et les boutons de la barre qui débordent ou se chevauchent. */
  const seen = (...ids) => page.evaluate((ids) => ids.filter((id) => document.getElementById(id).checkVisibility()), ids);
  const clashes = () => page.evaluate(() => {
    const boxes = [...document.querySelectorAll('#title, #purse, #pages button, .go button, #back, #tabs button, #tavern-tabs button, #cook, #create, #join')].filter((e) => e.checkVisibility()).map((e) => ({ id: e.id || e.textContent, r: e.getBoundingClientRect() }));
    const out = boxes.filter(({ r, id }) => r.right > innerWidth + 1 || r.left < -1 || (r.height < 40 && id !== 'title' && id !== 'purse' && document.body.classList.contains('touch'))).map((b) => b.id);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) out.push(`${a.id}/${b.id}`); }));
    return out;
  });
  const enter = async (id) => {
    const [x, z, y] = BOURG.stations.find((s) => s.id === id).at;
    await page.evaluate(([x, z, y]) => window.maquette3d.bourg.go(x, z, y), [x, z, y]);
    await until((title) => document.querySelector('.town-card b').textContent === title && !document.querySelector('.town-card').hidden, BOURG.stations.find((s) => s.id === id).name);
    if (options.hasTouch) await page.tap('.town-card button'); else await page.keyboard.press('KeyF');
    return until((id) => document.getElementById('menu').dataset.lieu === id && !document.getElementById('menu').hidden, id);
  };
  const cells = (tab) => page.evaluate((tab) => [...document.querySelectorAll(`#tab-${tab} .cell`)].map((c) => c.value), tab);
  await until(() => window.maquette3d.bourg);

  say('le comptoir s’ouvre', await enter('quetes'));
  await snap('comptoir');
  let shown = await seen('foe', 'outfit', 'fight', 'stroll', 'accept', 'back', 'options', 'account');
  say('comptoir : les monstres, pas l’équipement', shown.join() === 'foe,accept,back', shown.join());
  say('comptoir : rien ne se chevauche', !(await clashes()).length, (await clashes()).join(' ; '));
  if (options.hasTouch) await page.tap('#pages [data-go=salon]');
  say('comptoir : on peut y créer un salon', (await seen('create')).length === 1);
  if (options.hasTouch) await page.tap('#pages [data-go=chasse]');
  await press('#foe [value=long]');
  say('comptoir : un monstre fermé ne s’accepte pas', await page.evaluate(() => document.getElementById('accept').disabled && /Niveau 8/.test(document.getElementById('accept').textContent)));
  await press('#foe [value=crapaud]');
  await press('#accept');
  say('accepter ramène au bourg, avec cette cible', await until(() => document.getElementById('menu').hidden && /Crapaud/.test(document.querySelector('.town-where span').textContent)));

  say('la forge s’ouvre', await enter('forge'));
  await page.waitForTimeout(300);
  await snap('forge');
  shown = await seen('foe', 'lobby', 'outfit', 'accept', 'back', 'account');
  say('forge : l’équipement seul', shown.join() === 'outfit,back', shown.join());
  say('forge : rien ne se chevauche', !(await clashes()).length, (await clashes()).join(' ; '));
  let arms = await cells('armes');
  say('forge : seulement ce qui n’est pas à lui', arms.includes('lames_vouivre') && !arms.includes('epee') && !(await cells('armure')).includes('vouivre_casque'), `${arms.length} armes`);
  say('forge : s’ouvre sur ce qu’il peut fabriquer', await page.evaluate(() => { const b = document.querySelector('#card [data-act=forge]'); return b && !b.disabled; }));
  say('forge : pas de vivres', !(await cells('materiaux')).includes('rouge'));
  const made = await page.evaluate(() => document.querySelector('#card [data-act=forge]').value);
  await press('#card [data-act=forge]');
  say('forge : l’objet fabriqué quitte la grille', !(await cells('armes')).includes(made) && (await cells('armes')).length === arms.length - 1);
  say('forge : sa fiche reste sous les yeux, prête à équiper', await page.evaluate((made) => document.querySelector('#card [data-act=equip]')?.value === made && window.maquette3d.vault.save.made.includes(made), made), made);
  await press(`#tab-armes [value=${await page.evaluate(() => document.querySelector('#tab-armes .cell[data-state=manque]').value)}]`);
  await press('#card [data-hunt]');
  say('forge : un matériau manquant mène au monstre, au comptoir', await page.evaluate(() => document.getElementById('menu').dataset.lieu === 'quetes' && document.getElementById('foe').checkVisibility()));
  await press('#back');
  say('« Retour au bourg » referme', await page.evaluate(() => document.getElementById('menu').hidden));

  const purse = () => page.evaluate(() => [window.maquette3d.vault.save.gold, window.maquette3d.vault.save.meal, document.querySelector('#purse b').textContent].join());
  say('forge : l’arme a coûté 150 écus', await purse() === '80,,80', await purse());

  say('l’échoppe s’ouvre', await enter('echoppe'));
  await page.waitForTimeout(300);
  shown = await seen('shop', 'tavern', 'outfit', 'foe', 'lobby', 'purse', 'back');
  say('échoppe : l’étal seul', shown.join() === 'shop,purse,back', shown.join());
  await press('#goods [value=chou]');
  await press('#goods [value=piment]');
  say('échoppe : légume et épice achetés', await purse() === '50,,50' && /tu en as 1/.test(await page.textContent('#goods [value=chou]')), await purse());
  say('échoppe : rien ne se chevauche', !(await clashes()).length, (await clashes()).join(' ; '));
  await snap('echoppe');
  await press('#back');

  say('la taverne s’ouvre', await enter('taverne'));
  await page.waitForTimeout(300);
  shown = await seen('tavern', 'outfit', 'foe', 'lobby', 'purse', 'back');
  say('taverne : la carte seule, et la bourse', shown.join() === 'tavern,purse,back', shown.join());
  say('taverne : rien ne se chevauche', !(await clashes()).length, (await clashes()).join(' ; '));
  await press('#meals [value=ragout]');
  say('taverne : un repas se paie', await purse() === '20,ragout,20', await purse());
  say('taverne : trop pauvre pour un autre', await page.evaluate(() => document.querySelector('#meals [value=soupe]').disabled && /manque 10/.test(document.querySelector('#meals [value=soupe]').textContent)));
  await snap('taverne');
  await press('#tavern-tabs [value=hearth]');
  say('cuisine : proposée avec ce qu’on a', await page.textContent('#plate h3') === 'Rôti au chou et au piment', await page.textContent('#plate h3'));
  await press('#pantry [value=thym]');
  say('cuisine : ce qui manque est dit', await page.evaluate(() => document.getElementById('cook').disabled) && /Thym : à l’échoppe/.test(await page.textContent('#plate')));
  await snap('manque');
  await press('#pantry [value=piment]');
  say('cuisine : rien ne se chevauche, « Cuisiner » est sous les yeux', !(await clashes()).length && await page.evaluate(() => { const r = document.getElementById('cook').getBoundingClientRect(); return r.bottom <= innerHeight; }), (await clashes()).join(' ; '));
  await snap('cuisine');
  const tight = await page.evaluate(() => [...document.querySelectorAll('#pantry button')].filter((b) => { const [name, n] = ['span', 'b'].map((x) => { const range = document.createRange(); range.selectNodeContents(b.querySelector(x)); return range.getBoundingClientRect(); }); const box = b.getBoundingClientRect(); return name.right > box.right || (name.right > n.left && name.left < n.right && name.bottom > n.top + 2 && name.top < n.bottom - 2); }).map((b) => b.value));
  say('cuisine : chaque nom tient dans sa case, sans toucher sa quantité', !tight.length, tight.join(' '));
  await press('#cook');
  say('cuisine : le plat remplace le repas, un de chaque est parti', await page.evaluate(() => { const { meal, food, grocery } = window.maquette3d.vault.save; return meal === 'rouge+chou+piment' && food.rouge === 2 && !Object.keys(grocery).length; }));
  await press('#back');

  say('le panneau des primes s’ouvre', await enter('primes'));
  await page.waitForTimeout(300);
  shown = await seen('board', 'shop', 'tavern', 'outfit', 'foe', 'lobby', 'purse', 'back');
  say('panneau : les commandes seules', shown.join() === 'board,purse,back', shown.join());
  say('panneau : rien ne se chevauche ni ne dépasse', !(await clashes()).length && await page.evaluate(() => document.querySelectorAll('.order').length === 6 && [...document.querySelectorAll('.order button')].every((b) => { const r = b.getBoundingClientRect(); return r.right <= innerWidth && b.scrollWidth <= b.clientWidth + 1; })), (await clashes()).join(' ; '));
  await snap('primes');
  await press('.order [data-do=deliver]');
  say('panneau : livrée et payée, elle ne revient pas', await page.evaluate(() => { const { gold, bag, orders } = window.maquette3d.vault.save; return gold === 120 && !bag.minotaure_corne && orders.done.join() === 'minotaure_corne' && document.querySelectorAll('.order.paid').length === 1; }));
  const costs = () => page.evaluate(() => [window.maquette3d.vault.save.gold, document.querySelector('.order [data-do=swap]').textContent.trim()].join(' '));
  await press('.order [value=cuir][data-do=swap]');
  const first = await costs();
  await press('.order [value=cocatrix_crete][data-do=swap]');
  say('panneau : changer coûte 10, puis 20, puis 30', first === '110 Changer−20' && await costs() === '90 Changer−30' && await page.evaluate(() => { const { list } = window.maquette3d.vault.save.orders; return new Set(list).size === 6 && !list.includes('cocatrix_crete'); }), `${first} ; ${await costs()}`);
  await press('.order [value=crapaud_nenuphar][data-do=hunt]');
  say('panneau : « Chasser » mène au monstre, qui rappelle la commande', await page.evaluate(() => document.getElementById('menu').dataset.lieu === 'quetes' && /Crapaud/.test(document.querySelector('#beast h3').textContent) && /Commande/.test(document.querySelector('#beast .wanted').textContent)));
  await press('#back');

  say('le coffre s’ouvre', await enter('coffre'));
  await page.waitForTimeout(300);
  await snap('coffre');
  say('coffre : l’essai de la forge n’y est plus', !(await page.locator('#doll .trial').count()));
  arms = await cells('armes');
  const pieces = await cells('armure');
  say('coffre : seulement ce qui est à lui', arms.includes('epee') && [...arms, ...pieces].includes(made) && pieces.includes('vouivre_casque') && !arms.includes('epee_astre'), `${arms.length} armes, ${pieces.length} pièces`);
  await press('[data-tab=accessoires]');
  say('coffre : un rayon vide le dit', /Rien pour l’instant/.test(await page.textContent('#tab-accessoires')));
  await press('[data-tab=materiaux]');
  await press('#satchel [value=rouge]');
  say('coffre : les vivres qu’on a, et leur fiche', (await cells('materiaux')).filter((id) => ['rouge', 'volaille', 'reptile', 'carapace'].includes(id)).join() === 'rouge,carapace' && /tu en as 2/.test(await page.textContent('#card')));
  await snap('vivres');
  say('coffre : rien ne se chevauche', !(await clashes()).length, (await clashes()).join(' ; '));
  if (!options.hasTouch) {
    await page.keyboard.press('KeyF');
    say('F referme aussi', await page.evaluate(() => document.getElementById('menu').hidden));
    await page.keyboard.press('Escape');
  } else { await press('#back'); await page.tap('#pad-menu'); }
  await until(() => !document.getElementById('menu').hidden);
  shown = await seen('foe', 'outfit', 'fight', 'accept', 'back', 'lobby', 'stroll', 'train');
  say('menu d’Échap : salon, bourg et entraînement seulement', shown.join() === 'lobby,stroll,train', shown.join());
  say('menu d’Échap : rien ne se chevauche', !(await clashes()).length, (await clashes()).join(' ; '));
  await snap('menu');
  if (options.hasTouch) await page.tap('#pages [data-go=reglages]');
  say('menu d’Échap : réglages et tutoriel', (await seen('options', 'tutorial')).length === 2);
  await snap('reglages');
  await page.context().close();
}
const PHONE = { hasTouch: true, isMobile: true };
for (const [name, options] of [['ordinateur', { viewport: { width: 1280, height: 760 } }], ['petit', { viewport: { width: 568, height: 320 }, ...PHONE }], ['courant', { viewport: { width: 863, height: 360 }, ...PHONE }]]) {
  try { await visit(name, options); } catch (e) { check(`${name} : déroulé complet`, false, e.message.split('\n')[0]); }
}
await browser.close();
await web.close();
console.log(failed ? `${failed} échec(s)` : 'tout est bon');
process.exit(failed ? 1 : 0);
