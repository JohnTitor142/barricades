// Le jeu au téléphone : de vrais appuis à plusieurs doigts, sur deux tailles d'écran.   node tools/tactile.mjs [prefixe_captures]
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false, hmr: false } });
await web.listen();
const browser = await chromium.launch();
let failed = 0;
const PHONES = [['petit', devices['iPhone SE landscape']], ['courant', devices['Pixel 7 landscape']]];
const TARGET = 40; // px : une cible plus petite se rate au doigt (44 conseillés ; les onglets serrés en font 40)
const load = async (page) => { await page.goto(`${web.resolvedUrls.local[0]}?bourg=non`, { timeout: 60_000 }); await page.waitForFunction(() => window.maquette3d && !document.getElementById('fight').disabled, null, { timeout: 60_000 }); await page.evaluate(() => { for (const id of ['mood', 'decor']) { const box = document.getElementById(id); box.checked = false; box.dispatchEvent(new Event('change')); } }); if (await page.isVisible('#teach')) await page.tap('#teach-close'); }; // première visite : « Plus tard »
// On contrôle les doigts, pas l'image : sans carte graphique, l'ambiance ralentit la page au point qu'un appui n'aboutit pas toujours.

/** Sans carte graphique, dessiner bloque tout : on espace les images. window.slow = true les laisse s'enchaîner, comme un téléphone qui peine. */
const sparing = (page) => page.addInitScript(() => { const draw = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.slow ? draw(f) : setTimeout(() => draw(f), 250)); });

async function phone([name, { defaultBrowserType, ...device }]) {
  const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${name} : ${what}${detail === '' ? '' : ` : ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`); };
  const context = await browser.newContext(device);
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  page.on('pageerror', (e) => check('page sans erreur', false, e.message));
  const shot = async (what) => { if (shots) await page.screenshot({ path: `${shots}-${name}-${what}.png` }); };
  await sparing(page);
  await load(page);
  const cdp = await context.newCDPSession(page);
  // Les doigts posés. Le protocole compare avec l'appel d'avant : un doigt absent de la liste s'est levé.
  const down = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [...down].map(([id, [x, y]]) => ({ id, x, y })) });
  const touch = async (id, x, y) => { down.set(id, [x, y]); await send('touchStart'); };
  const slide = async (id, x, y, steps = 4) => { const [a, b] = down.get(id); for (let i = 1; i <= steps; i++) { down.set(id, [a + ((x - a) * i) / steps, b + ((y - b) * i) / steps]); await send('touchMove'); } };
  const lift = async (id) => { down.delete(id); await send(down.size ? 'touchMove' : 'touchEnd'); };
  const middle = async (what) => { const b = await page.locator(what).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const run = (ticks) => page.evaluate((n) => { const m = window.maquette3d; for (let i = 0; i < n; i++) m.step(1000 / 60); }, ticks);
  const see = () => page.evaluate(() => { const { hero, view, sim } = window.maquette3d; const { h } = hero; return { x: hero.pos.x, z: hero.pos.z, shell: h.shell, action: h.action, move: h.move, charge: h.charge, drawn: h.drawn, yaw: view.goal.yaw, tilt: view.goal.tilt, zoom: view.goal.view, hp: sim.hp }; });
  /** Tout ce qui se touche et se voit : assez grand, à l'écran, et rien par-dessus. */
  const targets = (root) => page.evaluate(([root, least]) => [...document.querySelectorAll(`${root} :is(button, input, select, .spell)`)].flatMap((el) => {
    if (!el.checkVisibility({ visibilityProperty: true }) || el.disabled || el.type === 'checkbox') return [];
    const r = el.getBoundingClientRect();
    const id = el.id || el.dataset.press || el.dataset.go || el.dataset.tab || el.dataset.slot || el.value || el.className;
    const box = el.parentElement.closest('#shelves > div, #beasts, #card, #lobby, #options')?.getBoundingClientRect();
    const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
    if (box && (y > box.bottom - 4 || y < box.top + 4)) return []; // plus bas dans la liste
    const top = document.elementFromPoint(x, y);
    return [
      ...(el.type !== 'range' && (r.width < least || r.height < least) ? [`${id} trop petit ${Math.round(r.width)}×${Math.round(r.height)}`] : []),
      ...(r.x < 0 || r.y < 0 || r.right > innerWidth + 0.5 || (!box && r.bottom > innerHeight + 0.5) ? [`${id} hors écran`] : []),
      ...(top && (top === el || el.contains(top) || top.closest('label')?.contains(el)) ? [] : [`${id} caché par ${top?.id || top?.className || top?.tagName}`]),
    ];
  }), [root, TARGET]);

  check('commandes au doigt actives d’emblée', await page.evaluate(() => document.body.classList.contains('touch')));

  // ---- Le menu ----
  for (const tab of ['chasse', 'equipement', 'salon', 'reglages']) {
    await page.tap(`[data-go=${tab}]`);
    await page.waitForTimeout(250);
    const wide = await page.evaluate(() => [...document.querySelectorAll('#menu, #sheet, #doll, #stats, #stash, #card, #beast, #lobby, #options, #tabs')].filter((x) => x.checkVisibility() && x.scrollWidth > x.clientWidth + 1).map((x) => `${x.id} ${x.scrollWidth} > ${x.clientWidth}`));
    check(`menu, page ${tab} : cibles et largeurs`, !wide.length && !(await targets('#menu')).length, [...wide, ...await targets('#menu')].join(', '));
    await shot(`menu-${tab}`);
  }
  await page.tap('[data-go=equipement]');
  const slot = (what) => page.locator(`[data-slot=${what}]`).getAttribute('aria-label');
  const listTop = () => page.evaluate(() => document.getElementById('shelves').firstElementChild.scrollTop);
  await page.tap('#hunter [value=epee_behemoth]');
  check('toucher une arme montre sa fiche', (await page.textContent('#card h3')) !== 'Lame du mercenaire' && (await slot('arme')).startsWith('Lame du mercenaire'));
  let [x, y] = await middle('#hunter [value=epee_behemoth]');
  await page.evaluate(() => { window.slow = true; }); await page.waitForTimeout(500);
  // Sans attendre la réponse de la page entre deux points : un vrai doigt ne l'attend pas non plus
  const swipe = [touch(1, x, y)];
  for (let i = 1; i <= 8; i++) { await new Promise((ok) => { setTimeout(ok, 16); }); swipe.push(slide(1, x + 2, y - i * 9, 1)); }
  await Promise.all(swipe);
  await page.waitForTimeout(400);
  const scrolled = await listTop();
  check('glisser vers le haut fait défiler, sans rien prendre', scrolled > 20 && !await page.locator('#carried').count(), Math.round(scrolled));
  await lift(1);
  await page.evaluate(() => { window.slow = false; });
  await page.waitForTimeout(300);
  await page.evaluate(() => { document.getElementById('shelves').firstElementChild.scrollTop = 0; });
  // Prendre de côté, puis lâcher sur le chasseur
  [x, y] = await middle('#hunter [value=epee_behemoth]');
  const doll = await middle('#preview');
  await touch(1, x, y);
  await slide(1, x - 30, y + 4);
  await slide(1, doll[0], doll[1], 8);
  const ghost = await page.locator('#carried').boundingBox();
  check('glisser vers le chasseur : la carte suit, au-dessus du doigt', ghost && ghost.y + ghost.height <= doll[1] && Math.abs(ghost.x + ghost.width / 2 - doll[0]) < 3, ghost && [Math.round(ghost.x), Math.round(ghost.y), Math.round(ghost.width), Math.round(ghost.height)]);
  await shot('glisser');
  await lift(1);
  check('lâcher sur le chasseur l’équipe (à l’essai)', !(await slot('arme')).startsWith('Lame du mercenaire'), await slot('arme'));
  // Appui long, puis n'importe quelle direction
  await page.tap('[data-tab=armure]');
  await page.evaluate(() => { document.getElementById('shelves').firstElementChild.scrollTop = 0; });
  const piece = '#gear [value=vouivre_bottes]';
  await page.locator(piece).scrollIntoViewIfNeeded();
  const before = await listTop();
  [x, y] = await middle(piece);
  await touch(1, x, y);
  const lifted = await page.waitForSelector('#carried', { timeout: 3000 }).then(() => 1, () => 0);
  await slide(1, x, y - 50);
  check('appui long : la pièce se prend, la liste ne défile plus', lifted === 1 && await listTop() === before && await page.locator('#carried').count() === 1);
  await slide(1, doll[0], doll[1]);
  await lift(1);
  check('puis se pose sur le chasseur', (await slot('bottes')).includes('ailées'), await slot('bottes'));
  [x, y] = await middle(piece);
  await touch(1, x, y); await page.waitForSelector('#carried'); await slide(1, x + 30, y + 10); await lift(1);
  check('lâcher à côté ne change rien', !await page.locator('#carried').count() && (await slot('bottes')).includes('ailées'));

  // ---- Le combat ---- (la page n'avance plus toute seule : on compte les ticks)
  const fight = async (weapon, button = '#train') => {
    if (weapon) await page.evaluate((w) => { document.querySelector('[data-tab=armes]').click(); document.querySelector(`#hunter [value=${w}]`).dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); }, weapon);
    await page.tap(button);
    await page.waitForFunction(() => document.getElementById('menu').hidden);
    await page.waitForTimeout(700); // au moins une image, pour les noms des coups
    await page.evaluate(() => { const m = window.maquette3d; document.getElementById('auto').checked = false; m.stop(); m.place(0, 14, 0, 0, 0); m.view.face(-Math.PI / 2); });
  };
  const menu = () => page.evaluate(() => { document.getElementById('menu').hidden = false; });
  await fight('epee');
  await shot('combat');
  check('affichage : cibles', !(await targets('#hud')).length, (await targets('#hud')).join(', '));
  const crossing = await page.evaluate(() => {
    const boxes = ['#vitals', '#boss-bar', '#flasks', '#tools', '#steed', '#pad-menu', '#pad-track', '#trainer', ...['left', 'right', 'roll', 'burst'].map((p) => `[data-press=${p}]`)].map((q) => [q, document.querySelector(q).getBoundingClientRect()]);
    const round = (q) => q.startsWith('[data-press');
    return boxes.flatMap(([a, p], i) => boxes.slice(i + 1).filter(([b, q]) => (round(a) && round(b) ? Math.hypot(p.x + p.width / 2 - q.x - q.width / 2, p.y + p.height / 2 - q.y - q.height / 2) < (p.width + q.width) / 2 : p.x < q.right && q.x < p.right && p.y < q.bottom && q.y < p.bottom)).map(([b]) => `${a} et ${b}`));
  });
  check('affichage : rien ne se chevauche', !crossing.length, crossing.join(', '));

  const { width: W, height: H } = device.viewport;
  let a = await see();
  await touch(1, W * 0.2, H * 0.55);
  await slide(1, W * 0.2, H * 0.55 - 40);
  const stick = await page.locator('#stick').boundingBox();
  check('joystick : apparaît sous le pouce', Math.abs(stick.x - W * 0.2) < 1.5 && Math.abs(stick.y - H * 0.55) < 1.5, [Math.round(stick.x), Math.round(stick.y)]);
  await run(30);
  let b = await see();
  check('joystick vers le haut : il avance vers le monstre', a.z - b.z > 1 && Math.abs(a.x - b.x) < 0.2, (a.z - b.z).toFixed(2));
  // L'autre pouce attaque pendant ce temps (arme déjà en main : le premier coup, dégainé, ne se charge pas)
  await page.evaluate(() => { window.maquette3d.hero.h.drawn = true; });
  let big = await middle('[data-press=left]');
  await touch(2, ...big);
  await run(45);
  await shot('charge');
  b = await see();
  check('gros bouton maintenu, joystick tenu : il charge', b.charge > 0 && b.action !== 'idle', [b.action, b.charge]);
  await lift(2);
  await run(4);
  b = await see();
  check('relâché : le coup part', b.action === 'attack' || b.action === 'strike' || Boolean(b.move && b.action !== 'charge'), [b.action, b.move]);
  await lift(1);
  await run(150);
  a = await see(); await run(20); b = await see();
  check('joystick lâché : il s’arrête', Math.hypot(a.x - b.x, a.z - b.z) < 0.01);
  // Course : poussé bien plus loin
  await page.evaluate(() => window.maquette3d.place(0, 14, 0, 0, 0));
  await touch(1, W * 0.2, H * 0.75);
  await slide(1, W * 0.2 + 60, H * 0.75);
  await page.waitForTimeout(260); await run(2);
  check('poussé normalement : il marche', !await page.locator('#stick.sprint').count());
  await slide(1, W * 0.2 + 104, H * 0.75);
  await page.waitForTimeout(260);
  await run(60);
  a = await see(); await run(30); b = await see();
  check('poussé loin : il court', Math.hypot(a.x - b.x, a.z - b.z) > 3.8, Math.hypot(a.x - b.x, a.z - b.z).toFixed(2));
  await lift(1);
  await run(60);

  // Un simple appui sur l'image ne doit pas devenir un clic de souris, donc une attaque
  await page.touchscreen.tap(W * 0.55, H * 0.5);
  await page.touchscreen.tap(W * 0.25, H * 0.5);
  await run(5);
  check('toucher l’image n’attaque pas', (await see()).action === 'idle', (await see()).action);
  for (const [what, want] of [['right', 'attaque'], ['roll', 'roulade'], ['burst', 'rupture']]) {
    await page.evaluate(() => window.maquette3d.place(0, 14, 0, 0, 0));
    await touch(1, ...await middle(`[data-press=${what}]`)); await run(3); const s = await see(); await lift(1);
    check(`bouton ${want}`, s.action !== 'idle', [s.action, s.move]);
    await run(150);
  }

  // La vue
  await page.evaluate(() => window.maquette3d.place(0, 14, 0, 0, 0));
  a = await see();
  await touch(1, W * 0.6, H * 0.4); await slide(1, W * 0.6 + 60, H * 0.4); b = await see(); await lift(1);
  check('glisser à droite tourne la vue', Math.abs(a.yaw - b.yaw) > 0.15, (b.yaw - a.yaw).toFixed(2));
  await touch(1, W * 0.52, H * 0.4); await touch(2, W * 0.62, H * 0.4); a = await see(); await slide(2, W * 0.62 + 50, H * 0.4); b = await see(); await lift(1); await lift(2);
  check('écarter deux doigts ne change pas le recul, il est fixe', b.zoom === a.zoom && b.zoom <= 24, [a.zoom.toFixed(1), b.zoom.toFixed(1)]);
  // Suivre : il se déplace sur le côté, la vue revient sur le monstre ; éteint, elle ne bouge pas
  const drift = async () => { await page.waitForTimeout(800); return page.evaluate(() => { const m = window.maquette3d; m.view.face(-Math.PI / 2 + 1.2); m.place(0, 14, 0, 0, 0); const off = () => Math.abs(Math.atan2(Math.sin(m.view.ahead + Math.PI / 2), Math.cos(m.view.ahead + Math.PI / 2))); const from = off(); for (let i = 0; i < 90; i++) m.advance(1000 / 60); return [from.toFixed(2), off().toFixed(2)].map(Number); }); };
  let d = await drift();
  check('« Suivre » : la vue revient sur le monstre', d[1] < 0.6 && d[0] > 1.1, d);
  await page.tap('#pad-track');
  d = await drift();
  check('« Suivre » éteint : la vue ne bouge plus seule', Math.abs(d[0] - d[1]) < 0.02, d);
  await page.tap('#pad-track');

  // Sans viser : à portée, la vue de travers, le coup touche quand même
  const landed = await page.evaluate(() => {
    const m = window.maquette3d;
    m.place(0, 14, 0, 0, Math.PI / 2); // le monstre lui fait face
    m.step(1000 / 60);
    const leg = m.targets().balls.filter((x) => x.y > 4).reduce((a, b) => (b.h - b.r < a.h - a.r ? b : a)); // la partie la plus basse devant lui : une patte
    m.place(leg.x, leg.y + leg.r + 1.2, 0, 0, Math.PI / 2);
    m.view.face(-Math.PI / 2 + 0.9);
    m.sim.hp = 3000;
    return m.sim.hp;
  });
  await touch(1, ...big); await run(3); await lift(1); await run(80);
  b = await see();
  check('vue de travers : le coup va quand même au monstre', b.hp !== landed, [landed, b.hp, b.action, b.move, b.z.toFixed(1), await page.evaluate(() => window.maquette3d.hero.h.facing.toFixed(2))]);

  // Menu pendant qu'un bouton est tenu : rien ne reste enfoncé
  await run(90);
  await touch(1, ...await middle('[data-press=burst]'));
  check('Rupture tenue : elle relèverait un allié', await page.evaluate(() => window.maquette3d.keys.has('KeyF')));
  await page.evaluate(() => document.getElementById('pad-menu').click());
  await lift(1);
  check('menu ouvert en plein appui : plus rien n’est tenu', await page.evaluate(() => !document.getElementById('menu').hidden && !window.maquette3d.keys.size && !document.querySelector('#pad .down')));
  check('menu de pause : cibles', !(await targets('#menu')).length, (await targets('#menu')).join(', '));
  await shot('pause');
  await page.tap('[data-go=equipement]');
  await page.waitForTimeout(300);
  const tall = await page.evaluate(() => { const doll = document.getElementById('doll'); return [document.getElementById('trial-note').getBoundingClientRect().bottom, doll.getBoundingClientRect().bottom].map(Math.round); });
  check('pièce à l’essai : la note tient sous le chasseur', tall[0] <= tall[1], tall);
  await shot('essai');

  // ---- L'arc : bander, viser du même doigt, décocher ----
  await fight('arc');
  a = await see();
  big = await middle('[data-press=left]');
  await touch(1, ...big);
  await run(30);
  await slide(1, big[0] - 50, big[1] - 20);
  await run(30);
  await page.evaluate(() => window.maquette3d.advance(1));
  await shot('arc');
  b = await see();
  check('arc : maintenir bande la corde, glisser vise', b.charge > 30 && Math.abs(b.yaw - a.yaw) > 0.1, [b.action, b.charge, (b.yaw - a.yaw).toFixed(2)]);
  check('arc : le viseur est au milieu', await page.evaluate(() => { const r = document.getElementById('reticle').getBoundingClientRect(); return Math.abs(r.x + r.width / 2 - innerWidth / 2) < 40; }));
  const bow = () => page.evaluate(() => { const { h } = window.maquette3d.hero; return { action: h.action, move: h.move, trace: h.trace, ...h.quiver }; });
  const [star, quiver] = [await middle('[data-press=mark]'), await middle('[data-press=load]')];
  await touch(2, ...star);
  await run(3);
  await lift(2);
  await run(30);
  b = await bow();
  check('arc : « Traçante » pendant qu’on bande la décoche', b.trace < 0.5, JSON.stringify(b));
  await lift(1);
  await run(12);
  b = await see();
  check('arc : relâcher décoche', Boolean(b.move) && b.charge === 0 || b.action === 'attack', [b.action, b.move, b.charge]);
  await run(70);
  const yaw = (await see()).yaw;
  await touch(2, ...quiver);
  await page.waitForTimeout(250);
  await slide(2, quiver[0] + 40, quiver[1] - 24);
  await page.waitForFunction(() => document.querySelector('#wheel .on')?.textContent === 'Perforant', null, { timeout: 2000 }).catch(() => {}); // dessinée à l'image suivante
  const wheel = await page.evaluate(() => { const el = document.getElementById('wheel'); const r = el.getBoundingClientRect(); return { open: !el.hidden, inside: r.top >= 0 && r.bottom <= innerHeight, on: el.querySelector('.on')?.textContent }; });
  check('arc : tenir le carquois ouvre la roue, glisser choisit', wheel.open && wheel.inside && wheel.on === 'Perforant', JSON.stringify(wheel));
  await shot('roue');
  await lift(2);
  await run(75);
  b = await bow();
  check('arc : lâcher recharge avec cet enduit, sans tourner la vue', b.coat === 'perforant' && b.left === 10 && Math.abs((await see()).yaw - yaw) < 0.05, JSON.stringify(b));
  await run(120); await menu();

  // ---- La lance : garde tant que le petit bouton est tenu ----
  await fight('lance');
  await touch(1, ...await middle('[data-press=right]')); await run(40); a = await see(); await lift(1); await run(40); b = await see();
  check('lance : garde tenue, puis baissée', a.action === 'guard' && b.action !== 'guard', [a.action, b.action]);
  await menu();

  // ---- Potions et sorts ----
  await page.evaluate(() => { document.querySelector('[data-tab=armure]').click(); document.querySelector('#gear [value=astre_casque]').click(); document.querySelector('#card [data-act=set]').click(); });
  await fight('epee');
  check('trois sorts : cibles', !(await targets('#hud')).length, (await targets('#hud')).join(', '));
  await shot('sorts');
  for (const i of [1, 2, 3]) {
    await touch(1, ...await middle(`#spells .spell:nth-child(${i})`)); await run(3); a = await see(); await lift(1);
    check(`sort ${i}`, a.action !== 'idle' || a.shell > 0, a.shell ? 'armure' : a.action);
    await run(240);
  }
  await page.evaluate(() => { window.maquette3d.hero.h.hp = 30; });
  await touch(1, ...await middle('#flasks .spell:nth-child(1)')); await run(3); a = await see(); await lift(1);
  check('potion', a.action === 'drink' || a.action === 'sheathe', a.action);
  for (const [i, tool] of [[1, 'fosse'], [2, 'foudre'], [3, 'fumi']]) {
    await page.evaluate(() => { const m = window.maquette3d; m.place(0, 20, 0, 0, 0); });
    await touch(1, ...await middle(`#tools .spell:nth-child(${i})`)); await run(3);
    const using = await page.evaluate(() => window.maquette3d.hero.h.tool);
    await lift(1);
    check(`sacoche : ${tool}`, using === tool, using);
  }

  // ---- La récolte : le bouton Rupture dépèce, « Terminer » se tient ----
  await run(200); await menu();
  await fight('epee', '#fight');
  await page.evaluate(() => { const m = window.maquette3d; m.sim.hp = 1; for (let i = 0; i < 900 && !m.state().over; i++) { const b = m.targets().balls.toSorted((p, q) => p.h - p.r - q.h + q.r)[0]; m.hero.h.hp = 100; if (i % 90 === 0) m.hero.pos.set(b.x, 0, b.y + b.r + 1.5); m.play({ aim: Math.atan2(b.y - m.hero.pos.z, b.x - m.hero.pos.x), left: i % 20 === 0 }); m.step(1000 / 60); } m.play(null); });
  check('un vrai coup termine le monstre', await page.evaluate(() => window.maquette3d.state().over) === 'won');
  await run(200);
  await page.evaluate(() => { const m = window.maquette3d; m.hero.pos.set(m.sim.x, 0, m.sim.y + 4); m.step(16); m.advance(1); });
  await page.waitForTimeout(600);
  await shot('recolte');
  check('récolte : cibles', !(await targets('#hud')).length, (await targets('#hud')).join(', '));
  check('récolte : le bouton dit « Dépecer »', (await page.textContent('[data-press=burst]')).trim() === 'Dépecer', (await page.textContent('[data-press=burst]')).trim());
  await touch(1, ...await middle('[data-press=burst]')); await run(100); a = await see(); await lift(1);
  check('récolte : le bouton dépèce', a.action === 'carve', a.action);
  await run(100);
  await touch(1, ...await middle('#harvest-done')); await run(30); await lift(1); await run(60);
  check('récolte : « Terminer » effleuré ne suffit pas', await page.evaluate(() => Boolean(window.maquette3d.gather)));
  await touch(1, ...await middle('#harvest-done')); await run(70); await lift(1);
  await page.waitForTimeout(700);
  check('récolte : « Terminer » tenu ouvre le bilan', await page.evaluate(() => !window.maquette3d.gather && !document.getElementById('report').hidden));
  await shot('bilan');
  check('bilan : cibles', !(await targets('#report')).length, (await targets('#report')).join(', '));
  check('bilan : rien ne dépasse en largeur', await page.evaluate(() => { const b = document.getElementById('report-body'); return b.scrollWidth <= b.clientWidth; }));
  await page.tap('#report-close');
  check('bilan fermé : le menu', await page.evaluate(() => document.getElementById('report').hidden && !document.getElementById('menu').hidden));

  // ---- Téléphone debout : pause et consigne ----
  await load(page);
  await page.tap('#train');
  await page.waitForTimeout(500);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: H, height: W, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } }); // en plein écran, Playwright refuse de changer la taille
  await page.waitForTimeout(600);
  check('debout : consigne et pause', await page.evaluate(() => document.getElementById('turn').contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)) && !document.getElementById('menu').hidden));
  await context.close();
}

/** Un ordinateur : rien de tout cela n'apparaît, sauf si on touche l'écran. */
async function desktop() {
  const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ordinateur : ${what}${detail === '' ? '' : ` : ${detail}`}`); };
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, hasTouch: true })).newPage();
  await sparing(page);
  page.on('pageerror', (e) => check('page sans erreur', false, e.message));
  await load(page);
  const on = () => page.evaluate(() => [document.body.classList.contains('touch'), document.getElementById('pad').checkVisibility(), document.getElementById('pages').checkVisibility()].join());
  await page.mouse.click(5, 5);
  check('à la souris : ni boutons ni pages', await on() === 'false,false,false', await on());
  await page.touchscreen.tap(5, 5);
  check('écran tactile touché : les boutons viennent', (await on()).startsWith('true,true'), await on());
  await page.mouse.click(5, 5);
  check('retour à la souris : ils repartent', await on() === 'false,false,false', await on());
  await page.context().close();
}

try { await Promise.all([...PHONES.map(phone), desktop()]); } catch (e) { failed++; console.log('NON', e); } finally { await browser.close(); await web.close(); }
console.log(failed ? `${failed} NON` : 'tout est bon');
process.exit(failed ? 1 : 0);
