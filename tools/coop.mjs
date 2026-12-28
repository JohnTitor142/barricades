// Deux vraies pages et un vrai serveur, avec de la latence simulée : se voir, se pousser, frapper, se relever, esquiver.
// node tools/coop.mjs [aller-retour ajouté en ms, 100 par défaut] [prefixe_captures, ou -] [corps|feu|piege]     (Playwright requis)
// corps : bousculade, coups, relève (Minotaure) ; feu : projectiles et étourdissement (Vouivre) ; piege : piège et capture. Sans précision : corps.
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { createApp } from '../server/src/app.ts';
import { beginAttack } from '../shared/src/boss.ts';
import { topple } from '../shared/src/stagger.ts';
import { createWounds } from '../shared/src/wound.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const lag = Number(process.argv[2] ?? 100);
const shots = process.argv[3] === '-' ? undefined : process.argv[3];
const part = process.argv[4] ?? 'corps';
const game = createApp('').listen(0);
await new Promise((ok) => game.once('listening', ok));
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false, proxy: { '/api': `http://localhost:${game.address().port}`, '/ws': { target: `ws://localhost:${game.address().port}`, ws: true } } } });
await web.listen();
const base = web.resolvedUrls.local[0];
const browser = await chromium.launch();
let failed = 0;
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${what}${detail === '' ? '' : ` : ${detail}`}`); };
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

const open = async (name, query) => {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  page.on('pageerror', (e) => check(`${name} sans erreur`, false, e.message));
  await page.addInitScript((made) => localStorage.setItem('sac', JSON.stringify({ v: 1, bag: {}, made: Object.values(made), worn: made })), { casque: 'vouivre_casque', plastron: 'vouivre_plastron', bottes: 'vouivre_bottes' }); // les trois sorts
  await page.addInitScript(() => { // sans carte graphique, une image prend 200 ms et bloque le réseau : on n'en dessine que deux par seconde
    const draw = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => (window.blind ? setTimeout(() => window.requestAnimationFrame(f), 50) : window.sparing ? setTimeout(() => (window.blind ? window.requestAnimationFrame(f) : draw(f)), 500) : draw(f));
  });
  await page.goto(`${base}?retard=${lag}&bourg=non${query}`);
  await page.waitForFunction(() => window.maquette3d && !document.getElementById('create').disabled, null, { timeout: 45_000 });
  // Ici on contrôle le réseau, pas l'image : sans carte graphique, l'ambiance ralentit trois pages au point de doubler la latence mesurée.
  await page.evaluate(() => { for (const id of ['mood', 'decor']) { const box = document.getElementById(id); box.checked = false; box.dispatchEvent(new Event('change')); } });
  return page;
};
/** Fait tourner les règles à la vraie vitesse même si l'affichage logiciel rame. */
const drive = (page) => page.evaluate(() => {
  const m = window.maquette3d;
  m.stop();
  window.sparing = true;
  let last = performance.now();
  let rest = 0;
  setInterval(() => { const now = performance.now(); rest = Math.min(200, rest + now - last); last = now; for (; rest >= 1000 / 60; rest -= 1000 / 60) { window.each?.(); m.step(1000 / 60); } window.after?.(rest); }, 4);
});
const at = (page) => page.evaluate(() => { const { hero } = window.maquette3d; return { x: hero.pos.x, z: hero.pos.z, hp: hero.h.hp, action: hero.h.action }; });
const put = (page, x, z, aim) => page.evaluate(([x, z, aim]) => { const m = window.maquette3d; m.hero.pos.set(x, 0, z); m.play({ aim }); }, [x, z, aim]);

try {
  const a = await open('A', '');
  await a.fill('#pseudo', 'Ana');
  await a.click('#create');
  await a.waitForFunction(() => document.getElementById('room-code').textContent.length === 4);
  const code = await a.textContent('#room-code');
  const b = await open('B', `&salon=${code}`);
  await b.keyboard.type('Bob'); // le lien d'invitation demande son nom
  await b.keyboard.press('Enter');
  await a.waitForFunction(() => document.getElementById('members').textContent.includes('Bob'));
  await b.click('[data-tab=armes]');
  await b.evaluate(() => { const { vault } = window.maquette3d; vault.save = { ...vault.save, made: [...vault.save.made, 'lames_vouivre'] }; });
  await b.dblclick('#hunter [value=lames_vouivre]');
  await a.waitForFunction(() => document.getElementById('members').textContent.includes('Griffes de braise'));
  if (shots) await a.screenshot({ path: `${shots}-salon.png` });
  if (part === 'feu') { await a.click('#foe [value=vouivre]'); await a.click('[data-tab=armes]'); await a.dblclick('#hunter [value=arc]'); }
  await a.click('#fight');
  for (const p of [a, b]) await p.waitForFunction(() => document.getElementById('menu').hidden && window.maquette3d.allies[0]?.seen, null, { timeout: 8000 });
  check('le combat démarre chez les deux', true, `salon ${code}`);
  check('A voit B avec son modèle d’arme', await a.evaluate(() => window.maquette3d.allies[0].weaponId) === 'lames_vouivre', 'lames_vouivre');
  const suit = await a.evaluate(() => window.maquette3d.allies[0].look);
  check('A voit B avec son armure', suit === 'lames_vouivre vouivre_casque vouivre_plastron vouivre_bottes', suit);
  await drive(a);
  await drive(b);
  for (const far of [78, -78, 78]) { // 7 s : le ping médian retombe à sa vraie valeur. Ils changent de bout, sinon le monstre s'approche et charge (60 m).
    if (part !== 'feu') { await put(a, 0, far, 0); await put(b, 3, far, Math.PI); }
    await sleep(2350);
  }
  const ping = await a.evaluate(() => window.maquette3d.link.ping);
  check('latence proche de celle demandée', Math.abs(ping - lag) < 60, `${Math.round(ping)} ms`);

  if (part === 'feu') await flames(a, b, code);
  else if (part === 'piege') await snare(a, b);
  else await bodies(a, b);
  await b.close();
  const alone = (timeout) => a.waitForFunction(() => document.getElementById('members').children.length === 1 && window.maquette3d.allies.length === 0, null, { timeout }).then(() => true, () => false);
  const quit = await alone(4000);
  const seen = quit ? '' : await a.evaluate(() => `${document.getElementById('members').textContent}, ${window.maquette3d.allies.length} allié(s)`);
  check('B parti : il disparaît chez A', quit, quit ? '' : `après 4 s : ${seen} ; ${(await alone(20_000)) ? 'parti ensuite' : 'toujours là après 24 s'}`);
} catch (e) {
  check('déroulé complet', false, e.message.split('\n')[0]);
} finally {
  await browser.close();
  await web.close();
  game.closeAllConnections();
  game.close();
}
console.log(failed ? `${failed} échec(s)` : 'tout est bon');
process.exit(failed ? 1 : 0);

/** Les mêmes flammes au même endroit chez les deux, et un étourdissement que tout le monde voit. */
async function flames(a, b, code) {
  for (const p of [a, b]) await p.evaluate(() => {
    const m = window.maquette3d;
    window.log = [];
    window.after = (rest) => { for (const s of m.state().shots) window.log.push([performance.timeOrigin + performance.now(), s.id, s.kind, s.age + rest, s.now.x, s.now.y, s.tx, s.ty]); };
    window.each = () => { m.hero.h.hp = 100; }; // ils restent plantés là : on regarde, on ne joue pas
  });
  const far = async () => { const s = await a.evaluate(() => ({ x: window.maquette3d.sim.x, y: window.maquette3d.sim.y })); await put(a, s.x, s.y + 26, 0); await put(b, s.x + 14, s.y + 24, 0); };
  const boss = [...game.rooms.all.values()][0].boss;
  for (const id of ['embers', 'rain']) { // le serveur lance, les pages suivent
    await far();
    await sleep(lag + 300);
    beginAttack(boss, id);
    await sleep(4500);
  }
  const [la, lb] = [await a.evaluate(() => window.log), await b.evaluate(() => window.log)];
  for (const kind of ['ball', 'drop']) {
    const gaps = [];
    const byId = Map.groupBy(lb.filter((r) => r[2] === kind), (r) => r[1]);
    for (const r of la) {
      if (r[2] !== kind) continue;
      const near = (byId.get(r[1]) ?? []).reduce((best, q) => (Math.abs(q[0] - r[0]) < Math.abs((best?.[0] ?? 1e18) - r[0]) ? q : best), null);
      if (near && Math.abs(near[0] - r[0]) < 8) gaps.push([Math.hypot(near[4] - r[4], near[5] - r[5]), Math.abs(near[3] - r[3])]);
    }
    const most = (i) => gaps.map((g) => g[i]).sort((p, q) => p - q)[Math.floor(gaps.length * 0.95)];
    check(kind === 'ball' ? 'les boules de feu volent au même endroit chez les deux' : 'les braises tombent au même endroit et au même moment', gaps.length > 100 && most(0) < 0.8 && most(1) < 60,
      `${gaps.length} comparaisons, ${most(0)?.toFixed(2)} m et ${Math.round(most(1))} ms d'écart (95 %)`);
  }
  // La ruée : le serveur la mène, les pages la suivent ; elle doit passer au même endroit chez les deux.
  for (const p of [a, b]) await p.evaluate(() => { window.log = []; window.after = () => { const m = window.maquette3d; if (m.state().attack === 'charge' && m.state().time > 800) window.log.push([performance.timeOrigin + performance.now(), m.sim.x, m.sim.y, m.state().time]); }; });
  await far();
  for (const p of [a, b]) await p.evaluate(() => { window.blind = true; }); // une image de 200 ms au départ (25 m/s) ferait 5 m d'écart : c'est l'outil qui rame, pas le jeu
  await sleep(lag + 800);
  beginAttack(boss, 'charge');
  await sleep(3000 + 2 * lag);
  for (const p of [a, b]) await p.evaluate(() => { window.blind = false; });
  const [ra, rb] = [await a.evaluate(() => window.log), await b.evaluate(() => window.log)];
  const off = ra.flatMap((r) => { const q = rb.reduce((best, x) => (Math.abs(x[0] - r[0]) < Math.abs((best?.[0] ?? 1e18) - r[0]) ? x : best), null); return q && Math.abs(q[0] - r[0]) < 8 ? [Math.hypot(q[1] - r[1], q[2] - r[2])] : []; }).sort((p, q) => p - q);
  const ran = ra.length ? Math.hypot(ra.at(-1)[1] - ra[0][1], ra.at(-1)[2] - ra[0][2]) : 0;
  check('la ruée passe au même endroit chez les deux', off.length > 40 && ran > 15 && off[Math.floor(off.length * 0.95)] < 2, `${ran.toFixed(0)} m parcourus, ${off[Math.floor(off.length * 0.95)]?.toFixed(2)} m d'écart (95 %)`);

  // Il se tourne par à-coups, puis le cleave le retourne : même orientation au même instant chez les deux.
  for (const p of [a, b]) await p.evaluate(() => { window.log = []; window.after = () => { const m = window.maquette3d; window.log.push([performance.timeOrigin + performance.now(), m.sim.facing, m.sim.x, m.sim.y, m.sim.attack?.id ?? (m.sim.pivot ? 'à-coup' : '')]); }; });
  Object.assign(boss, { attack: null, cooldown: 1e9, eager: null });
  for (const p of [a, b]) { const s = await a.evaluate(() => ({ x: window.maquette3d.sim.x, y: window.maquette3d.sim.y, facing: window.maquette3d.sim.facing })); await put(p, s.x - Math.sin(s.facing) * 9, s.y - Math.cos(s.facing) * 9, 0); }
  for (const p of [a, b]) await p.evaluate(() => { window.blind = true; }); // un à-coup va à 230° par seconde : une image de 60 ms ferait 14° d'écart
  await sleep(4000);
  beginAttack(boss, 'cleave');
  await sleep(2600);
  for (const p of [a, b]) await p.evaluate(() => { window.blind = false; });
  const [ta, tb] = [await a.evaluate(() => window.log), await b.evaluate(() => window.log)];
  for (const [kind, name] of [['à-coup', 'il se tourne par à-coups'], ['cleave', 'le cleave le retourne']]) {
    const seen = ta.filter((r) => r[4] === kind);
    const gaps = seen.flatMap((r) => { const q = tb.reduce((best, x) => (Math.abs(x[0] - r[0]) < Math.abs((best?.[0] ?? 1e18) - r[0]) ? x : best), null); return q && Math.abs(q[0] - r[0]) < 8 ? [(Math.abs(Math.atan2(Math.sin(q[1] - r[1]), Math.cos(q[1] - r[1]))) * 180) / Math.PI] : []; }).sort((p, q) => p - q);
    const worst = gaps[Math.floor(gaps.length * 0.95)];
    check(`${name}, pareil chez les deux`, gaps.length > 30 && worst < 12, `${gaps.length} comparaisons, ${worst?.toFixed(1)}° d'écart (95 %)`);
  }

  // Sous un seuil de points de vie, il enrage ; un retour de queue enchaîné sur un premier coup arrive chez les deux au même moment.
  Object.assign(boss, { attack: null, cooldown: 1e9, hp: Math.round(0.45 * boss.full) });
  await sleep(600 + lag);
  const cry = [a, b].map((p) => p.evaluate(() => { const m = window.maquette3d; return [m.sim.rage, m.sim.attack?.id, document.getElementById('boss-bar').classList.contains('rage')]; }));
  const seen = await Promise.all(cry);
  await sleep(2600);
  const red = await Promise.all([a, b].map((p) => p.evaluate(() => document.getElementById('boss-bar').classList.contains('rage'))));
  check('il enrage chez les deux', seen.every(([rage, id]) => rage && id === 'fury') && red.every(Boolean), JSON.stringify(seen));
  Object.assign(boss, { attack: null, cooldown: 1e9, eager: null });
  for (const p of [a, b]) await p.evaluate(() => { window.each = () => { Object.assign(window.maquette3d.hero.h, { hp: 100, grace: 30 }); }; }); // touchés, ils seraient projetés hors de portée du second coup
  for (const [p, d] of [[a, 9], [b, 10]]) await put(p, boss.x + Math.sin(boss.facing) * d, boss.y + Math.cos(boss.facing) * d, 0);
  await sleep(lag + 200);
  for (const p of [a, b]) await p.evaluate(() => { window.log = []; let last = -1; window.after = () => { const { sim } = window.maquette3d; if (sim.attack && sim.serial !== last) { last = sim.serial; window.log.push([performance.timeOrigin + performance.now() - sim.time, sim.attack.id, sim.attack.total]); } }; });
  for (const p of [a, b]) await p.evaluate(() => { window.blind = true; }); // une image prend 200 ms ici : elle fausserait l'heure relevée
  await sleep(300);
  do { boss.step = 0; beginAttack(boss, 'cleave'); } while (boss.keep); // jusqu'à tirer un enchaînement
  await sleep(4200);
  const [ca, cb] = [await a.evaluate(() => window.log), await b.evaluate(() => window.log)];
  for (const p of [a, b]) await p.evaluate(() => { window.blind = false; });
  const { flow } = boss.sheet.attacks.find((x) => x.id === 'cleave');
  const pair = (log) => log.length >= 2 && log[0][1] === 'cleave' && log[1][1] === 'lash' && log[0][2] === flow && Math.abs(log[1][0] - log[0][0] - flow) < 80;
  check('le double coup de queue arrive au même moment chez les deux', pair(ca) && pair(cb) && ca.length === cb.length && ca.every((x, i) => Math.abs(x[0] - cb[i][0]) < 60), JSON.stringify([ca, cb].map((l) => l.map((x) => [Math.round(x[0] - ca[0][0]), x[1], x[2]]))));
  for (const p of [a, b]) await p.evaluate(() => { window.each = () => { window.maquette3d.hero.h.hp = 100; }; });
  Object.assign(boss, { attack: null, cooldown: 1500 });

  // A tire : B voit la flèche, et le monstre perd les mêmes points chez les deux.
  for (const p of [a, b]) await p.evaluate(() => { // compte les flèches qui partent dans chaque page
    const { arrows } = window.maquette3d;
    const add = arrows.add.bind(arrows);
    window.loosed = 0;
    arrows.add = (list, mine) => { window.loosed += list.length; add(list, mine); };
  });
  const before = await a.evaluate(() => window.maquette3d.state().hp);
  await a.evaluate(() => {
    const m = window.maquette3d;
    window.after = null;
    let n = 0;
    window.each = () => { // il se place à 13 m et vise la tête
      const h = m.hero.h; h.hp = 100; h.grace = 30; n++; // renversé à l'instant du tir, B le verrait tomber avant de tirer
      const d = m.parts().find((p) => p.name === 'tête').discs[0];
      if (n === 1) { m.hero.pos.set(d.x + Math.sin(m.sim.facing) * 13, 0, d.z + Math.cos(m.sim.facing) * 13); h.action = 'idle'; }
      const [x, z] = [d.x - m.hero.pos.x, d.z - m.hero.pos.z];
      m.play({ aim: Math.atan2(z, x), pitch: Math.atan2(d.y - 1.5, Math.hypot(x, z)), left: h.action !== 'attack', leftHeld: false });
    };
  });
  await sleep(4000);
  await a.evaluate(() => { window.each = () => { window.maquette3d.hero.h.hp = 100; }; window.maquette3d.play({}); });
  await sleep(1800 + 3 * lag); // le temps que la dernière flèche arrive
  const [ha, hb] = await Promise.all([a, b].map((p) => p.evaluate(() => window.maquette3d.state().hp)));
  const [na, nb] = await Promise.all([a, b].map((p) => p.evaluate(() => window.loosed)));
  check('A tire à l’arc : B voit toutes les flèches, le monstre perd les mêmes points chez les deux', na > 3 && na === nb && ha < before && ha === hb, `${na} flèches parties, ${nb} vues, ${before} puis ${ha} et ${hb} PV`);
  const burned = await Promise.all([a, b].map((p) => p.evaluate(() => window.maquette3d.state().burned.length)));
  // A plante sa balise puis tire : B voit la balise, et l'éclat coûte les mêmes points chez les deux.
  await a.evaluate(() => {
    const m = window.maquette3d;
    window.each = () => {
      const h = m.hero.h; h.hp = 100; h.grace = 30;
      if (!m.arrows.beacon()) h.trace = 1; // manquée (la tête bouge) : il recommence
      const d = m.parts().find((p) => p.name === 'tête').discs[0];
      const [x, z] = [d.x - m.hero.pos.x, d.z - m.hero.pos.z];
      const free = h.action !== 'attack';
      m.play({ aim: Math.atan2(z, x), pitch: Math.atan2(d.y - 1.5, Math.hypot(x, z)), mark: free && h.trace >= 1 && !m.arrows.beacon(), left: free && Boolean(m.arrows.beacon()), leftHeld: false });
    };
  });
  const lit = (page, mine) => page.waitForFunction((mine) => { const m = window.maquette3d; const x = m.arrows.beacon(mine ? 0 : m.allies[0].id); return x && x.stored > 0; }, mine, { timeout: 6000, polling: 16 }).then(() => true, () => false);
  const planted = await Promise.all([lit(a, true), lit(b, false)]);
  await a.evaluate(() => { window.each = () => { window.maquette3d.hero.h.hp = 100; }; window.maquette3d.play({}); });
  await sleep(600 + 2 * lag);
  const whole = await a.evaluate(() => window.maquette3d.state().hp);
  await Promise.all([[a, true], [b, false]].map(([p, mine]) => p.evaluate((mine) => { const m = window.maquette3d; const x = m.arrows.beacon(mine ? 0 : m.allies[0].id); if (x) x.left = 100; }, mine)));
  await sleep(700 + 3 * lag);
  const spent = await Promise.all([a, b].map((p) => p.evaluate(() => { const m = window.maquette3d; return { hp: m.state().hp, gone: !m.arrows.beacon(0) && !m.arrows.beacon(m.allies[0].id) }; })));
  check('balise de A : B la voit se charger, elle éclate, mêmes points perdus chez les deux', planted.every(Boolean) && spent.every((x) => x.gone) && spent[0].hp === spent[1].hp && whole - spent[0].hp > 20, `${planted.join(' et ')}, ${whole} puis ${spent.map((x) => x.hp).join(' et ')} PV`);
  // Puis sa baliste, qui laboure le monstre, et une flèche empoisonnée : B la voit partir, mêmes points et même poison chez les deux.
  const sore = (p) => p.evaluate(() => { const m = window.maquette3d; return { hp: m.state().hp, poison: m.sim.ailing.gauges.poison ?? 0 }; });
  await a.evaluate(() => {
    const m = window.maquette3d;
    let armed = false;
    m.hero.h.meter = 1;
    m.hero.h.quiver.coat = 'poison';
    window.each = () => {
      const h = m.hero.h; h.hp = 100; h.grace = 30;
      const d = m.parts().find((p) => p.name === 'corps').discs[0];
      const [x, z] = [d.x - m.hero.pos.x, d.z - m.hero.pos.z];
      const free = h.action !== 'attack' && h.action !== 'hurt';
      if (h.move === 'ballista') armed = true;
      m.play({ aim: Math.atan2(z, x), pitch: Math.atan2(d.y - 1.5, Math.hypot(x, z)), ultimate: free && !armed, left: free && armed && h.meter < 1, leftHeld: h.move === 'shot' && h.charge < 80 });
    };
  });
  const fired = await a.waitForFunction(() => window.maquette3d.struck.filter((x) => x.move === 'ballista').length >= 3 && (window.maquette3d.sim.ailing.gauges.poison ?? 0) > 0, null, { timeout: 12_000 }).then(() => true, () => false);
  const furrows = await a.evaluate(() => window.maquette3d.struck.filter((x) => x.move === 'ballista').length);
  await a.evaluate(() => { window.each = () => { window.maquette3d.hero.h.hp = 100; }; window.maquette3d.play({}); });
  await sleep(1200 + 3 * lag);
  const [ga, gb] = await Promise.all([a, b].map(sore));
  check('baliste puis poison de A : mêmes points perdus et même poison chez les deux', fired && ga.hp === gb.hp && spent[0].hp - ga.hp > 60 && gb.poison > 0 && Math.abs(ga.poison - gb.poison) < 1, `${furrows} touches, ${spent[0].hp} puis ${ga.hp} et ${gb.hp} PV, poison ${ga.poison.toFixed(1)} et ${gb.poison.toFixed(1)}`);
  check('qui reste planté est touché, l’un comme l’autre', burned.every((n) => n > 0), `${burned.join(' et ')} fois`);
  if (shots) await a.screenshot({ path: `${shots}-feu.png` });

  await a.waitForFunction(() => window.maquette3d.state().attack !== 'dive', null, { timeout: 8000 });
  await a.evaluate(() => { for (const part of ['corps', 'corps', 'corps', 'corps', 'tête', 'tête']) window.maquette3d.link.send({ t: 'hit', damage: 790, part, back: true, x: 0, y: 0, h: 1 }); });
  await sleep(lag + 700);
  const [sa, sb] = await Promise.all([a, b].map((p) => p.evaluate(() => window.maquette3d.state())));
  check('étourdi chez les deux, attaque coupée', sa.stun > 3000 && Math.abs(sa.stun - sb.stun) < 150 && !sa.attack && !sb.attack, `encore ${Math.round(sa.stun)} et ${Math.round(sb.stun)} ms`);
  if (shots) await b.screenshot({ path: `${shots}-etourdi.png` });
  await a.waitForFunction(() => window.maquette3d.state().stun === 0 && window.maquette3d.state().attack, null, { timeout: 15_000 }).then(() => check('puis il se relève et attaque', true), () => check('puis il se relève et attaque', false));

  // Sorts : le cri de B monte la jauge chez les deux ; A voit B bondir sous ses écailles.
  const jauge = () => Promise.all([a, b].map((p) => p.evaluate(() => window.maquette3d.state().gauge)));
  const cast = (slot) => b.evaluate((slot) => { const { h } = window.maquette3d.hero; Object.assign(h, { action: 'idle', grace: 200, hp: 100 }); window.maquette3d.play({ cast: slot }); }, slot);
  while (boss.attack) await sleep(5); // lancé, il serait hors de portée (14 m) avant le cri
  boss.cooldown = 2500;
  await b.evaluate(() => { const m = window.maquette3d; m.hero.pos.set(m.sim.x + 5, 0, m.sim.y + 5); });
  await sleep(2 * lag + 200);
  const calm = await jauge();
  await cast('casque');
  await sleep(900 + 3 * lag);
  const loud = await jauge();
  check('le rugissement de B monte la jauge chez les deux', loud.every((v, i) => v - calm[i] > 0.2) && Math.abs(loud[0] - loud[1]) < 0.02, `${calm.map((v) => v.toFixed(2)).join(' et ')}, puis ${loud.map((v) => v.toFixed(2)).join(' et ')}`);
  await cast('plastron');
  await sleep(120);
  await cast('bottes');
  await a.waitForFunction(() => { const [ally] = window.maquette3d.allies; return ally.action === 'vault' && ally.shell > 0; }, null, { timeout: 3000, polling: 30 }).then(() => check('A voit B bondir sous ses écailles', true), () => check('A voit B bondir sous ses écailles', false));

  await a.waitForFunction(() => window.maquette3d.state().attack !== 'dive', null, { timeout: 8000 });
  boss.wounds = createWounds(); // les coups d'avant ont pu ouvrir une plaie ailleurs
  const half = Math.ceil(0.51 * boss.sheet.parts.find((x) => x.id === 'queue').share * boss.full); // deux coups suffisent à la trancher
  await b.evaluate((half) => { for (let i = 0; i < 2; i++) window.maquette3d.link.send({ t: 'hit', damage: half, part: 'queue', back: true, x: 0, y: 0, h: 1 }); }, half);
  await sleep(2 * lag + 1200);
  const cut = await Promise.all([a, b].map((p) => p.evaluate(() => ({ ...window.maquette3d.state(), pieces: window.maquette3d.debris.length }))));
  check('queue tranchée par B : elle tombe chez les deux, et il chancelle', cut.every((s) => s.shown.join() === 'queue' && s.pieces === 1 && s.stun > 0 && s.stun < 2600), `encore ${cut.map((s) => Math.round(s.stun)).join(' et ')} ms`);
  const sores = await Promise.all([a, b].map((p) => p.evaluate(() => { const m = window.maquette3d; return { ...m.sim.wounds.open, k: m.parts().map((x) => x.name === 'queue' && x.factor).find(Boolean), text: document.getElementById('wound').textContent }; })));
  check('plaie ouverte par B : même zone et même durée chez les deux, les coups y font plus mal', sores.every((s) => s.zone === 'queue' && s.left > 20_000 && s.k === 1.3 && s.text.includes('queue')) && Math.abs(sores[0].left - sores[1].left) < 150, sores.map((s) => `${s.text}, encore ${Math.round(s.left)} ms`).join(' ; '));
  if (shots) await a.screenshot({ path: `${shots}-queue.png` });

  // Rupture de B sur la plaie : elle éclate, le monstre chancelle chez les deux. Celle qui arrive juste après ne vaut plus qu'un coup ordinaire.
  await a.waitForFunction(() => window.maquette3d.state().stun === 0 && !window.maquette3d.sim.reel, null, { timeout: 8000 });
  await a.waitForFunction(() => window.maquette3d.state().attack !== 'dive', null, { timeout: 8000 });
  await b.evaluate(() => { const m = window.maquette3d; m.sound.played.length = 0; m.link.send({ t: 'hit', damage: 120, part: 'queue', back: true, x: 0, y: 0, h: 1, burst: true }); });
  await a.evaluate(() => { window.maquette3d.sound.played.length = 0; });
  const reels = await Promise.all([a, b].map((p) => p.waitForFunction(() => { const m = window.maquette3d; const { reel, wounds } = m.sim; return reel && !wounds.open && !m.state().attack && { left: reel.ms - reel.t, now: performance.timeOrigin + performance.now() }; }, null, { timeout: 4000, polling: 16 }).then((h) => h.jsonValue(), () => null)));
  const gap = reels.every(Boolean) ? Math.abs(reels[0].left + reels[0].now - reels[1].left - reels[1].now) : Infinity;
  const heardBurst = await a.evaluate(() => window.maquette3d.sound.played.includes('rupture'));
  check('Rupture de B : la plaie éclate, il chancelle chez les deux, et A la voit', gap < 150 && heardBurst, reels.map((x) => (x ? `encore ${Math.round(x.left)} ms` : 'rien')).join(' et '));
  const hpWas = boss.hp;
  await b.evaluate(() => { window.maquette3d.link.send({ t: 'hit', damage: 120, part: 'queue', back: true, x: 0, y: 0, h: 1, burst: true }); });
  await sleep(lag + 400);
  check('une Rupture de trop vaut un coup ordinaire', hpWas - boss.hp === 20, `${hpWas - boss.hp} dégâts pour 120 annoncés`);

  // Garde parfaite de B : son attaque s'arrête chez les deux, il recule, et A voit l'éclat.
  // On attend que B, qui pare, voie l'attaque : A la voit parfois avant, et une parade contre la précédente ne compte pas.
  await b.waitForFunction(() => { const m = window.maquette3d; const s = m.state(); return !m.sim.reel && s.stun === 0 && s.active?.length && !s.shoots && !['dive', 'breath', 'fury'].includes(s.attack) && s.time < 700; }, null, { timeout: 40_000, polling: 16 });
  const from = [boss.x, boss.y];
  await b.evaluate(() => { const m = window.maquette3d; m.link.send({ t: 'parry', serial: m.sim.serial }); });
  const parried = await Promise.all([a, b].map((p) => p.waitForFunction(() => { const m = window.maquette3d; return m.sim.reel && !m.state().attack && m.sim.reel.t > 400; }, null, { timeout: 3000, polling: 16 }).then(() => true, () => false)));
  const slid = Math.hypot(boss.x - from[0], boss.y - from[1]);
  check('garde parfaite de B : attaque coupée et monstre repoussé chez les deux', parried.every(Boolean) && slid > 0.4, `recul de ${slid.toFixed(2)} m`);

  // Butin : la queue paie les deux. C arrive après : elle ne lui rapporte rien, mais la victoire paie les trois.
  const bags = (...pages) => Promise.all(pages.map((p) => p.evaluate(() => JSON.stringify(window.maquette3d.bag))));
  const both = await bags(a, b);
  check('butin : la queue tranchée paie les deux', both.every((x) => x === '{"aiguillon":1}'), both.join(' et '));
  const c = await open('C', `&salon=${code}`);
  await c.fill('#pseudo', 'Cid');
  await c.click('#join');
  await c.waitForFunction(() => window.maquette3d.state().shown.includes('queue'), null, { timeout: 15_000 });
  const [late] = await bags(c);
  check('butin : arrivé après, la queue ne lui rapporte rien', late === '{}', late);

  // Duel de force de C (grande épée) : sa charge pleine part au moment où la gueule arrive. Sans cliquer il est écrasé, en cliquant il renverse le monstre chez les trois.
  await drive(c);
  // D'abord, le monstre tombe étourdi à l'instant même du choc (son coup, ou celui d'un allié). Le serveur le refuse, C ne doit pas rester bloqué dedans.
  const clinch = async (clicks, brim = false) => {
    await b.evaluate(() => { window.maquette3d.sound.played.length = 0; });
    boss.stagger.buildup = 0;
    const fall = brim && setInterval(() => { if (boss.attack?.id === 'bite' && (boss.duel || boss.time >= 680)) { topple(boss.stagger, 3000); boss.attack = boss.duel = null; } }, 3);
    const bites = setInterval(() => { if (!boss.attack && !boss.reel && boss.stagger.left <= 0) beginAttack(boss, 'bite'); }, 200); // le serveur la fait mordre
    const met = await c.evaluate(() => new Promise((ok) => {
      const m = window.maquette3d;
      const until = performance.now() + 40_000;
      let bite = -1;
      m.hero.h.hp = 100;
      window.each = () => { if (!['attack', 'duel'].includes(m.hero.h.action)) m.hero.h.hp = 100; }; // les attaques d'avant ne doivent pas l'abattre
      const look = () => {
        const s = m.state();
        if (m.hero.h.action === 'duel') { window.each = null; return ok(true); }
        if (performance.now() > until) return ok(false);
        const near = s.attack === 'bite' && s.active[0][0] - s.time;
        if (near !== false && near > -30 && near < 60 && bite !== m.sim.serial) { // charge pleine lâchée à l'instant, à 8 m devant elle
          bite = m.sim.serial;
          const { x, y, facing } = m.sim;
          m.hero.pos.set(x + Math.sin(facing) * 8, 0, y + Math.cos(facing) * 8);
          Object.assign(m.hero.h, { hp: 100, action: 'attack', move: 'chop', drawn: true, charge: 74, t: 34, struck: [], facing: Math.atan2(-Math.cos(facing), -Math.sin(facing)), grace: 0 });
        }
        setTimeout(look, 8);
      };
      look();
    }));
    clearInterval(bites);
    if (brim) await sleep(2 * lag + 300);
    if (brim) await c.waitForFunction(() => window.maquette3d.hero.h.action !== 'duel', null, { timeout: 2000, polling: 16 }).catch(() => {}); // trois pages sans carte graphique : 2 images par seconde
    clearInterval(fall);
    if (!met) return { met };
    const before = await c.evaluate(() => window.maquette3d.tallied().perfect);
    if (brim) return { met, stun: boss.stagger.left, refused: !boss.duel, ...await c.evaluate(() => ({ action: window.maquette3d.hero.h.action, clashed: window.maquette3d.hero.h.clashed })) };
    await sleep(2 * lag + 250);
    const held = [Boolean(boss.duel), ...await Promise.all([a, b, c].map((p) => p.evaluate(() => Boolean(window.maquette3d.sim.duel))))];
    const until = Date.now() + 9000;
    const busy = () => c.evaluate(() => window.maquette3d.hero.h.action === 'duel');
    while (Date.now() < until && await busy()) if (clicks) await c.mouse.click(400, 300); else await sleep(40);
    return { met, held, ...await c.evaluate(() => { const { h } = window.maquette3d.hero; return { hp: h.hp, action: h.action, meter: h.meter, won: window.maquette3d.tallied().perfect }; }).then((x) => ({ ...x, won: x.won - before })) };
  };
  const dizzy = await clinch(false, true);
  check('étourdi à l’instant du choc : pas de duel, C enchaîne aussitôt', dizzy.met && dizzy.stun > 0 && dizzy.refused && dizzy.action !== 'duel', JSON.stringify(dizzy));
  await c.waitForFunction(() => window.maquette3d.state().stun === 0, null, { timeout: 12_000 });
  const lost = await clinch(false);
  await sleep(2 * lag + 300);
  check('duel de force de C sans cliquer : les trois et le serveur le voient, il est à terre et blessé, le monstre debout', lost.met && lost.held.every(Boolean) && lost.hp < 100 && !lost.won && ['felled', 'dead'].includes(lost.action) && !boss.duel && boss.stagger.left <= 0, JSON.stringify(lost));
  await c.waitForFunction(() => window.maquette3d.hero.h.action !== 'felled', null, { timeout: 8000 });
  const won = await clinch(true);
  const down = await Promise.all([a, b, c].map((p) => p.waitForFunction(() => { const s = window.maquette3d.state(); return s.stun > 800 && !s.attack && s.stun; }, null, { timeout: 3000, polling: 16 }).then((h) => h.jsonValue(), () => 0)));
  const rang = await b.evaluate(() => window.maquette3d.sound.played.includes('parfaite'));
  check('duel de force de C en cliquant : aucun dégât, monstre renversé chez les trois, et B le voit', won.met && won.held.every(Boolean) && won.won === 1 && won.hp === 100 && won.meter > 0.2 && down.every(Boolean) && boss.stagger.left > 0 && rang, `${JSON.stringify(won)}, encore ${down.map(Math.round).join(' et ')} ms au sol`);
  await a.waitForFunction(() => window.maquette3d.state().stun === 0, null, { timeout: 8000 });

  await b.evaluate(() => { for (let i = 0; i < 40; i++) window.maquette3d.link.send({ t: 'hit', damage: 790, part: 'corps', back: true, x: 0, y: 0, h: 1 }); });
  await sleep(2 * lag + 1500);
  const all = await bags(a, b, c);
  check('butin : la victoire paie les trois', all.join() === '{"aiguillon":1,"ecaille":3},{"aiguillon":1,"ecaille":3},{"ecaille":3}', all.join(' ; '));
  await c.close();
}

/** A pose un piège, B voit le monstre y tomber et le capture : le butin tombe chez les deux. */
async function snare(a, b) {
  const { boss } = [...game.rooms.all.values()][0];
  boss.cooldown = 1e9;
  Object.assign(boss, { attack: null, eager: null });
  for (const [p, x] of [[a, 0], [b, 6]]) await p.evaluate(([x]) => { const m = window.maquette3d; window.each = () => { m.hero.h.hp = 100; }; m.hero.pos.set(x, 0, 60); m.play({ aim: Math.PI }); m.hero.h.facing = Math.PI; }, [x]);
  Object.assign(boss, { x: 0, y: -40 });
  await sleep(400);
  await a.evaluate(() => window.maquette3d.play({ aim: Math.PI, tool: 'foudre' }));
  await a.waitForFunction(() => window.maquette3d.sim.traps.length === 1, null, { timeout: 6000 });
  check('le piège de A est au même endroit chez B', await b.evaluate(() => window.maquette3d.sim.traps.length === 1 && Math.abs(window.maquette3d.sim.traps[0].y - 60) < 1));
  const [trap] = boss.traps;
  Object.assign(boss, { x: trap.x, y: trap.y, hp: Math.round(0.2 * boss.full) });
  const caught = await Promise.all([a, b].map((p) => p.waitForFunction(() => window.maquette3d.sim.ailing.held?.kind === 'foudre', null, { timeout: 4000, polling: 16 }).then(() => true, () => false)));
  check('le monstre est pris chez les deux', caught.every(Boolean), caught.join());
  await b.evaluate(() => window.maquette3d.play({ aim: Math.PI, tool: 'fumi' })); // il est à 6 m, sur le chemin
  const won = await Promise.all([a, b].map((p) => p.waitForFunction(() => window.maquette3d.state().over === 'won' && window.maquette3d.sim.caught, null, { timeout: 4000 }).then(() => true, () => false)));
  check('la fumigène de B le capture chez les deux', won.every(Boolean), won.join());
  await sleep(600);
  const gained = await Promise.all([a, b].map((p) => p.evaluate(() => Object.values(window.maquette3d.bag).reduce((x, y) => x + y, 0))));
  check('chacun a son trophée et quatre morceaux', gained.every((n) => n >= 5), gained.join(' et '));
}

/** Se voir, se pousser, frapper, se relever, vaincre. */
async function bodies(a, b) {
  // Loin du monstre pour les essais : à l'autre bout de l'arène, hors de portée de sa charge (60 m), et une fois son attaque finie.
  // Le serveur l'empêche d'attaquer pendant ces essais : un monstre qui charge vite traverse l'arène et fausse les bousculades.
  const boss = [...game.rooms.all.values()][0].boss;
  const away = async () => {
    for (let i = 0; i < 12; i++) {
      if (!boss.attack) Object.assign(boss, { cooldown: 1e9, eager: null });
      const far = await a.evaluate(() => (window.maquette3d.sim.y > 0 ? -78 : 78));
      await put(a, 0, far, 0);
      await put(b, 6, far, Math.PI);
      await sleep(lag + 300);
      const calm = await a.evaluate((far) => { const s = window.maquette3d.sim; return !s.attack && Math.hypot(s.x, s.y - far) > 72; }, far);
      if (calm && !boss.attack && boss.cooldown > 1e8) { // un coup reçu à l'ouverture du combat ne compte pas dans l'essai qui suit
        for (const p of [a, b]) await p.evaluate(() => { window.maquette3d.hero.h.hp = 100; });
        return far;
      }
      await sleep(500);
    }
    throw new Error('le monstre ne laisse jamais de calme à 72 m');
  };
  let far = await away();
  await put(a, 0, far, 0);
  await sleep(lag + 300); // B doit d'abord voir A s'éloigner, sinon son écran le pousse
  await put(b, 3, far, Math.PI);
  await sleep(lag + 400);
  const seen = (await a.evaluate(() => window.maquette3d.allies))[0];
  check('A voit B là où il est', Math.hypot(seen.x - 3, seen.z - far) < 0.1, `${seen.x.toFixed(2)} ; ${seen.z.toFixed(2)}`);
  if (shots) { await a.evaluate(() => window.maquette3d.play({ mx: 0 })); await a.screenshot({ path: `${shots}-deux.png` }); }

  await a.evaluate(() => window.maquette3d.play({ mx: 1, aim: 0 }));
  await sleep(1300);
  await a.evaluate(() => window.maquette3d.play({ aim: 0 }));
  await sleep(lag + 300);
  let [pa, pb] = [await at(a), await at(b)];
  check('A marche sur B : B est poussé, sans être traversé', pb.x > 4 && pb.x - pa.x > 0.6, `B de 3 à ${pb.x.toFixed(1)} m, écart ${(pb.x - pa.x).toFixed(2)} m`);

  far = await away();
  await put(a, 0, far, 0);
  await sleep(lag + 300); // B doit d'abord voir A s'éloigner, sinon son écran le pousse
  await put(b, 3, far, Math.PI);
  await sleep(lag + 400);
  await a.evaluate(() => window.maquette3d.play({ roll: true, mx: 1, aim: 0 }));
  await sleep(500);
  await a.evaluate(() => window.maquette3d.play({ aim: 0 }));
  await sleep(lag + 700);
  pb = await at(b);
  check('A roule dans B : bourrade', pb.x > 4.5 && pb.hp === 100, `B de 3 à ${pb.x.toFixed(1)} m`);

  far = await away();
  await put(a, 0, far, 0);
  await sleep(lag + 300); // B doit d'abord voir A s'éloigner, sinon son écran le pousse
  await put(b, 1.8, far, Math.PI);
  await sleep(lag + 400);
  await b.evaluate(() => { const m = window.maquette3d; const mine = new Set(); m.hero.root.traverse((o) => mine.add(o)); window.blind = true; window.each = () => { const s = m.trails.live.find((x) => !mine.has(x.bone)); if (s) window.glow = `#${s.color.getHexString()}`; }; }); // sans dessiner : une image lente ferait lire d'un bloc toute la frappe de A
  await a.evaluate(() => window.maquette3d.play({ left: true, leftHeld: true, aim: 0 }));
  await sleep(1900);
  await a.evaluate(() => window.maquette3d.play({ aim: 0 }));
  await sleep(1000 + lag);
  pb = await at(b);
  const glow = await b.evaluate(() => { delete window.each; window.blind = false; return window.glow; });
  check('B voit la traînée de la lame de A, blanche car sans élément', glow === '#ffffff', glow);
  check('un coup chargé de A envoie B plus loin, sans dégâts', pb.x > 4 && pb.hp === 100, `B de 1,8 à ${pb.x.toFixed(1)} m, ${pb.hp} PV`);

  // B lance sa furie : A la voit commencer, puis finir par la Tempête.
  far = await away();
  const furious = (want) => a.waitForFunction((want) => window.maquette3d.allies[0].fury === want, want, { timeout: 4000 }).then(() => true, () => false);
  const push = (page) => page.evaluate(() => { const m = window.maquette3d; m.play({ burst: true, aim: 0 }); });
  await b.evaluate(() => { Object.assign(window.maquette3d.hero.h, { meter: 1, stamina: 100 }); });
  await push(b);
  const began = await furious(true);
  await sleep(900);
  await push(b);
  check('A voit la furie de B commencer, puis finir', began && await furious(false), began ? '' : 'jamais vue');
  await sleep(1800);

  far = await away();
  await put(a, 0, far, 0);
  await sleep(lag + 300);
  await put(b, 3, far, Math.PI);
  await sleep(lag + 400);
  await b.evaluate(() => { const { h } = window.maquette3d.hero; Object.assign(h, { action: 'felled', t: 0, fling: 2, dirX: 0, dirY: 1, hp: 60 }); });
  await a.evaluate(() => { const m = window.maquette3d; m.link.send({ t: 'shove', to: m.allies[0].id, x: 4, y: 0 }); }); // une bourrade pendant qu'il est à terre
  await sleep(lag + 500);
  const shown = (await a.evaluate(() => window.maquette3d.allies))[0].action;
  pb = await at(b);
  check('B renversé : A le voit à terre, et sa bourrade ne le touche pas', shown === 'felled' && Math.abs(pb.x - 3) < 0.3 && pb.hp === 60, `${shown}, B à ${pb.x.toFixed(1)} m, ${pb.hp} PV`);
  await sleep(1700);
  await b.evaluate(() => { window.maquette3d.hero.h.hp = 100; });

  // Le monstre, au même instant et au même endroit chez les deux ?
  for (const p of [a, b]) await p.evaluate(() => {
    const m = window.maquette3d;
    window.log = [];
    // Une fois à jour seulement : pendant un rattrapage, plusieurs pas ont la même heure.
    window.after = (rest) => { const s = m.sim; if (s.attack) window.log.push([performance.timeOrigin + performance.now(), s.serial, s.time + rest, s.x, s.y]); };
  });
  await put(a, 0, 10, -Math.PI / 2);
  await a.evaluate(() => { window.each = () => { window.maquette3d.hero.h.grace = 30; }; }); // A ne fait que regarder : intouchable
  await put(b, 8, 10, -Math.PI / 2);
  await b.evaluate(() => { // B esquive chaque coup au dernier moment, comme en solo
    const m = window.maquette3d;
    window.each = () => {
      const s = m.state();
      const { hero, sim } = m;
      const [dx, dz] = [sim.x - hero.pos.x, sim.y - hero.pos.z];
      const len = Math.hypot(dx, dz);
      const aim = Math.atan2(dz, dx);
      if (s.attack && s.active.some(([from]) => s.time > from - 120 && s.time < from - 60)) m.play({ roll: true, mx: dx / len, my: dz / len, aim });
      else if (len > m.sim.size * 1.7 + 0.5) m.play({ mx: dx / len, my: dz / len, aim });
      else m.play({ aim, ...(s.attack && s.time > s.active.at(-1)[1] + 130 && s.time < s.active.at(-1)[1] + 930 ? { left: true } : {}) });
    };
  });
  // Le serveur lui impose le tournoiement, un seul coup : ce robot roule à chaque impact, même de travers, et l'esquive s'use.
  boss.target = await a.evaluate(() => window.maquette3d.allies[0].id);
  const already = await b.evaluate(() => window.maquette3d.state().hits);
  Object.assign(boss, { attack: null, cooldown: 1e9, eager: null });
  for (let i = 0; i < 4; i++) {
    await sleep(500); // il se tourne vers B
    beginAttack(boss, 'tournoiement');
    await sleep(3950);
    boss.cooldown = 1e9;
  }
  const [la, lb] = [await a.evaluate(() => window.log), await b.evaluate(() => window.log)];
  const gaps = [];
  let place = 0;
  for (const [t, serial, time, x, y] of la) {
    const near = lb.reduce((best, r) => (r[1] === serial && Math.abs(r[0] - t) < Math.abs((best?.[0] ?? 1e18) - t) ? r : best), null);
    if (!near || Math.abs(near[0] - t) > 8 || time < 150) continue;
    gaps.push(Math.abs(near[2] - time));
    place = Math.max(place, Math.hypot(near[3] - x, near[4] - y));
  }
  gaps.sort((p, q) => p - q);
  const [half, most] = [0.5, 0.95].map((k) => Math.round(gaps[Math.floor(gaps.length * k)]));
  check('les attaques tombent au même moment chez les deux', gaps.length > 100 && most < 60, `${gaps.length} comparaisons, écart ${half} ms (médiane), ${most} ms (95 %), ${Math.round(gaps.at(-1))} ms au pire, ${place.toFixed(2)} m`);
  const [sa, sb] = [await a.evaluate(() => window.maquette3d.state()), await b.evaluate(() => window.maquette3d.state())];
  check('B roule à travers les coups malgré la latence', sb.hits === already && sb.feats > 1, `${sb.feats} esquives parfaites, touché ${sb.hits - already} fois`);
  check('les dégâts de B comptent chez A', sa.hp < boss.full && Math.abs(sa.hp - sb.hp) < 200, `${sa.hp} et ${sb.hp} PV`);
  if (shots) await a.screenshot({ path: `${shots}-combat.png` });
  boss.cooldown = 1500;

  // B tombe, A le relève.
  far = await away();
  await b.evaluate((far) => { const m = window.maquette3d; window.each = null; m.play({}); m.hero.pos.set(0, 0, far); Object.assign(m.hero.h, { action: 'dead', hp: 0, t: 0, move: null }); }, far);
  await sleep(lag + 400);
  await put(a, 1.2, far, Math.PI);
  await a.evaluate(() => { window.each = null; window.maquette3d.keys.add('KeyF'); });
  await sleep(1200);
  const down = (await a.evaluate(() => window.maquette3d.allies))[0];
  check('A voit B à terre et le relève', down.down > 0 && down.lift > 0.1, `${Math.round(down.lift * 100)} %`);
  if (shots) await a.screenshot({ path: `${shots}-releve.png` });
  await b.waitForFunction(() => window.maquette3d.hero.h.action !== 'dead', null, { timeout: 6000 }).catch(() => {});
  const up = await at(b);
  const lives = await a.evaluate(() => window.maquette3d.state().lives);
  check('B est debout, sans perdre de vie', up.action !== 'dead' && up.hp === 40 && lives === 3, `${up.hp} PV, ${lives} vies`);

  await a.evaluate(() => { const m = window.maquette3d; m.keys.clear(); for (let i = 0; i < 40; i++) m.link.send({ t: 'hit', damage: 800, part: 'corps', x: 0, y: 0, h: 1 }); });
  await b.waitForFunction(() => window.maquette3d.state().over === 'won', null, { timeout: 5000 }).catch(() => {});
  check('victoire chez les deux', await a.evaluate(() => window.maquette3d.state().over) === 'won' && await b.evaluate(() => window.maquette3d.state().over) === 'won');
}
