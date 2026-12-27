// Le tutoriel, de bout en bout : un robot réussit toutes les leçons des quatre armes, puis de vrais clics vérifient la première visite,
// la pause, le changement d'arme, le téléphone, et que rien n'est gagné.   node tools/lecons.mjs [epee,lames,lance,arc|page]
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const only = process.argv[2]?.split(',');
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false, hmr: false } });
await web.listen();
const base = web.resolvedUrls.local[0];
const browser = await chromium.launch();
let bad = 0;
const check = (what, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'ok ' : 'NON'} ${what}${more ? ` : ${more}` : ''}`); };
async function open(options = {}, save) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 640 }, ...options });
  const page = await context.newPage();
  page.on('pageerror', (e) => check('pas d’erreur dans la page', false, e.message));
  if (save) await page.addInitScript((s) => { localStorage.sac ??= JSON.stringify(s); }, save);
  await page.goto(base, { timeout: 120_000 });
  await page.waitForFunction(() => window.maquette3d && !document.getElementById('train').disabled, null, { timeout: 110_000 });
  return page;
}

/** Le robot : il lit la leçon en cours et fait le geste, comme un joueur moyen. Rend le temps de chaque leçon. */
const play = (page, kind, whole) => page.evaluate(async ({ kind, whole }) => {
  const m = window.maquette3d;
  await m.teach(kind, whole);
  m.stop();
  const T = 1000 / 60;
  const times = {};
  const reach = { epee: 2.3, lames: 1.5, lance: 3.2 }[kind];
  for (let t = 0; t < 400_000 && m.course; t += T) {
    const { now, praised } = m.course;
    if (!now) break;
    times[now.id] = (times[now.id] ?? 0) + T / 1000;
    if (times[now.id] > 60) { const { h, pos } = m.hero; return { times, stuck: `${now.id}, ${JSON.stringify({ open: m.sim.wounds.open?.zone, action: h.action, move: h.move, stamina: Math.round(h.stamina), at: [pos.x, pos.z].map(Math.round), boss: [m.sim.x, m.sim.y].map(Math.round), last: m.struck.slice(-3).map((x) => [x.move, x.part, x.burst]), near: m.parts().filter((p) => p.name === m.sim.wounds.open?.zone).flatMap((p) => p.discs).map((d) => [Math.hypot(d.x - pos.x, d.z - pos.z) - d.r, d.y - d.r].map((x) => +x.toFixed(1))) })}` }; }
    const { h, pos } = m.hero;
    const s = m.state();
    const { sim } = m;
    const input = { mx: 0, my: 0, aim: h.facing, rightHeld: false, leftHeld: false, sprint: false };
    const go = (x, z, near, sprint = false) => { const d = Math.hypot(x, z) || 1; if (d > near) Object.assign(input, { mx: x / d, my: z / d, sprint }); return d <= near; };
    const fromBoss = [pos.x - sim.x, pos.z - sim.y];
    if (praised) { /* il souffle */ }
    else if (now.id === 'marche' || now.id === 'sprint') { const d = Math.hypot(...fromBoss); Object.assign(input, { mx: -fromBoss[1] / d, my: fromBoss[0] / d, sprint: now.id === 'sprint' }); }
    else if (now.id === 'roulade') { if (h.action === 'idle' && !h.rolls) Object.assign(input, { roll: true, mx: -Math.sign(pos.x || 1) }); }
    else if (now.id === 'potion') { if (!h.thirst && h.action !== 'drink') input.drink = 'petite'; }
    else if (now.foe && now.id !== 'tete') { // face à elle, à 9 m
      input.aim = Math.atan2(-fromBoss[1], -fromBoss[0]);
      if (!s.attack) go(sim.x + 9.5 * Math.sin(sim.facing) - pos.x, sim.y + 9.5 * Math.cos(sim.facing) - pos.z, 0.8);
      const until = s.active?.map(([a]) => a - s.time).find((x) => x > -90) ?? 1e9;
      if (now.id === 'lance-garde' || now.id === 'lance-revers') { input.rightHeld = until < 500 || h.reply > 0; if (h.reply > 0) input.left = true; }
      else if (now.id === 'epee-duel') { // il charge avant qu'elle morde
        if (h.action === 'idle' && !s.attack && s.cooldown < 900) input.left = true;
        input.leftHeld = !s.attack ? h.charge < 100 : until > 130;
      } else if (now.id.startsWith('lance')) { input.rightHeld = until < 150; if (h.riposte > 0 || h.move?.startsWith('counter')) input.left = true; }
      else if (now.id === 'arc-tendue' && !(until < 120 && until > 40)) { input.leftHeld = h.action === 'roll' || Boolean(s.attack && !h.grazed); if (s.attack && h.action === 'idle' && !h.kept) input.left = true; }
      else if (until < 120 && until > 40 && h.action !== 'roll') Object.assign(input, { roll: true, leftHeld: now.id === 'arc-tendue', mx: -input.aim ? Math.cos(input.aim) : 1, my: Math.sin(input.aim) });
    } else if (now.id === 'depece') {
      const piece = m.debris.find((d) => d.skin);
      if (piece) { const { x, z } = piece.piece.position; go(x - pos.x, z - pos.z, 1); if (m.meatNear() && h.action !== 'carve' && !h.knife) Object.assign(input, { burst: true, mx: 0, my: 0 }); }
    } else {
      const want = { tete: 'tête', queue: 'queue', 'arc-tir': 'tête', rupture: sim.wounds.open?.zone }[now.id] ?? 'corps';
      let best = null;
      for (const p of m.parts()) if (p.name === want) for (const d of p.discs) {
        if (kind !== 'arc' && d.y - d.r > 3.3 && now.id !== 'tete') continue;
        const gap = Math.hypot(d.x - pos.x, d.z - pos.z) - d.r;
        if (!best || gap < best.gap) best = { gap, x: d.x - pos.x, z: d.z - pos.z, y: d.y, low: d.y - d.r < 3 };
      }
      if (best) {
        input.aim = Math.atan2(best.z, best.x);
        if (kind === 'arc') { input.pitch = Math.atan2(best.y - 1.5, Math.hypot(best.x, best.z)); if (best.gap > 16) go(best.x, best.z, 0); else if (best.gap < 8) go(...(Math.hypot(...fromBoss) < 7 ? fromBoss : [-best.x, -best.z]), 0, true); } // sous son ventre, il s'écarte du corps : fuir la tête le ferait tourner en rond
        // Pour la queue, il fait le tour au lieu de buter contre son corps.
        const front = Math.abs(m.stage.gap.angle) < 2.2; // de face, son corps arrête les flèches
        const round = kind === 'arc' ? want === 'queue' && front : best.gap > (reach ?? 99) && Math.hypot(...fromBoss) < 6 * sim.size && want === 'queue';
        if (round) { const d = Math.hypot(...fromBoss); Object.assign(input, { mx: -fromBoss[1] / d + 0.4 * fromBoss[0] / d, my: fromBoss[0] / d + 0.4 * fromBoss[1] / d }); }
        else if (kind !== 'arc') go(best.x, best.z, best.gap > reach ? 0 : 1e9);
        const low = kind === 'arc' || want !== 'tête' || best.low;
        if (!low) { Object.assign(input, { mx: 0, my: 0 }); if (!s.attack) go(sim.x + 9.5 * Math.sin(sim.facing) - pos.x, sim.y + 9.5 * Math.cos(sim.facing) - pos.z, 0.8); } // elle va mordre : il l'attend
        const there = low && !(kind === 'arc' && round) && (kind === 'arc' ? best.gap <= 17 && best.gap >= 7 : best.gap <= reach);
        const busy = h.action === 'attack';
        const phase = s.phase;
        const deep = now.id === 'epee-charge' || now.id === 'arc-bande';
        if (deep) { input.leftHeld = s.level < 3; if (there && !busy) input.left = true; else if (busy && s.level >= 3) input.leftHeld = false; }
        else if (now.id === 'epee-suite') { input.leftHeld = h.move === 'true' && s.level < 2; if (there && (!busy || phase === 'recovery')) input.left = true; }
        else if (now.id === 'epee-epaule') { input.leftHeld = true; if (there && !busy) input.left = true; else if (phase === 'charge') input.right = true; }
        else if (now.id === 'rupture' || now.id === 'epee-ultime' || now.id === 'lance-ultime' || now.id === 'arc-baliste' || now.id === 'lames-tempete' || (now.id === 'lames-furie' && !h.fury)) { if (there && !busy) input.burst = true; }
        else if (now.id === 'arc-enduit') { if (h.quiver.coat === 'simple' && h.action === 'idle') input.load = 'puissance'; }
        else if (now.id === 'arc-tracante' && !m.arrows.beacon()) { input.leftHeld = phase !== 'charge' || h.trace < 1; if (there && !busy) input.left = true; else if (phase === 'charge') input.right = true; }
        else if (now.id === 'lames-danse' || now.id === 'arc-perce') { if (!there) { /* il approche */ } else if (!busy) input.left = true; else if (h.move !== 'dance' && h.move !== 'pierce') input.right = true; }
        else if (there && (!busy || phase === 'recovery')) input.left = true;
      } else input.aim = Math.atan2(-fromBoss[1], -fromBoss[0]);
    }
    if (h.action === 'duel') Object.assign(input, { left: Math.floor(times[now.id] * 7) !== Math.floor((times[now.id] - T / 1000) * 7), leftHeld: false }); // bras de fer : 7 appuis par seconde
    m.play(input);
    m.step(T);
  }
  m.play(null);
  return { times, over: !m.course, save: JSON.parse(localStorage.sac ?? '{}'), title: document.getElementById('teach-title').textContent };
}, { kind, whole });

const kinds = ['epee', 'lames', 'lance', 'arc'].filter((k) => !only || only.includes(k));
try {
  await Promise.all(kinds.map(async (kind) => {
    const page = await open();
    const r = await play(page, kind, true);
    const all = Object.entries(r.times).map(([id, s]) => `${id} ${s.toFixed(1)} s`).join(', ');
    check(`${kind} : le robot finit toutes les leçons`, r.over && !r.stuck, r.stuck ? `bloqué à ${r.stuck} (${all})` : all);
    check(`${kind} : appris, sans rien gagner`, r.save?.taught?.includes(kind) && r.save.taught.includes('commun') && !r.save.xp && !Object.keys(r.save.bag ?? {}).length && !Object.keys(r.save.kills ?? {}).length, JSON.stringify(r.save));
    await page.context().close();
  }));

  if (!only || only.includes('page')) {
    const inTown = (page) => page.evaluate(() => ({ town: Boolean(window.maquette3d.bourg), menu: !document.getElementById('menu').hidden, teach: !document.getElementById('teach').hidden, course: Boolean(window.maquette3d.course), arm: window.maquette3d.vault.save.weapon, news: window.maquette3d.bourg?.news ?? '' }));
    const landed = (at) => at.town && !at.menu && !at.teach && !at.course;
    const started = (page) => page.waitForFunction(() => document.getElementById('menu').hidden && !document.getElementById('lesson').hidden, null, { timeout: 30_000 });
    const page = await open();
    const shown = (id) => page.evaluate((id) => !document.getElementById(id).hidden, id);
    const text = (id) => page.evaluate((id) => document.getElementById(id).textContent, id);
    check('première visite : le tutoriel est proposé, les quatre armes au choix', await shown('teach') && await page.locator('#teach-arms button').count() === 4);
    await page.click('#teach-close');
    let at = await inTown(page);
    check('« Plus tard » : l’arrivée au bourg, avec un mot d’accueil', landed(at) && at.news.startsWith('Bienvenue'), JSON.stringify(at));
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
    await page.click('#tutorial');
    await page.click('#teach-arms button[value=epee]');
    await started(page);
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
    await page.click('#teach-close');
    at = await inTown(page);
    check('tutoriel lancé depuis le bourg, puis quitté : retour au bourg', landed(at), JSON.stringify(at));
    await page.reload();
    await page.waitForFunction(() => window.maquette3d && !document.getElementById('train').disabled, null, { timeout: 110_000 });
    check('il n’est plus proposé ensuite', !await shown('teach'));
    check('les visites suivantes s’ouvrent au bourg', landed(await inTown(page)));
    await page.keyboard.press('Escape');
    await page.click('#tutorial');
    await page.click('#teach-arms button[value=lance]');
    await page.waitForFunction(() => document.getElementById('menu').hidden && !document.getElementById('lesson').hidden, null, { timeout: 30_000 });
    check('relancé du menu, à la lance', await page.evaluate(() => window.maquette3d.hero.weapon.id === 'lance' && window.maquette3d.sim.sheet.id === 'vouivre') && await text('lesson-title') === 'Bouger');
    await page.keyboard.down('KeyW');
    await page.waitForFunction(() => document.getElementById('lesson-title').textContent === 'Courir', null, { timeout: 20_000 });
    await page.keyboard.up('KeyW');
    check('au clavier, avancer valide la première leçon', true);
    await page.keyboard.press('KeyN');
    await page.waitForFunction(() => document.getElementById('lesson-title').textContent === 'Rouler');
    check('N passe une leçon', true);
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('teach').hidden);
    check('Échap : la pause du tutoriel', await text('teach-title') === 'Tutoriel en pause');
    await page.click('#teach-arms button[value=arc]');
    await page.waitForFunction(() => document.getElementById('menu').hidden && window.maquette3d.hero.weapon.id === 'arc');
    check('changer d’arme garde ce qui est fait', await page.evaluate(() => window.maquette3d.course.done.has('marche')) && await text('lesson-title') === 'Rouler');
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
    await page.click('#teach-close');
    const back = await page.evaluate(() => { const m = window.maquette3d; return { course: m.course, town: Boolean(m.bourg), menu: !document.getElementById('menu').hidden, foe: document.querySelector('#foe [aria-pressed=true]').value, taught: m.vault.save.taught }; });
    check('quitter : retour au bourg, une leçon passée ne compte pas comme apprise', !back.course && back.town && !back.menu && back.taught.join() === 'vu', JSON.stringify(back));
    await page.context().close();

    const fresh = await open();
    await fresh.click('#teach-arms button[value=lames]');
    await started(fresh);
    for (let i = 0; i < 20 && await fresh.evaluate(() => document.getElementById('teach').hidden); i++) await fresh.keyboard.press('KeyN');
    check('première visite, tutoriel fini : le bourg vient ensuite', await fresh.textContent('#teach-close') === 'Entrer au bourg');
    await fresh.click('#teach-close');
    at = await inTown(fresh);
    check('on y entre avec l’arme apprise', landed(at) && at.arm === 'lames' && at.news.startsWith('Bienvenue'), JSON.stringify(at));
    await fresh.context().close();

    const known = await open();
    await known.click('#teach-login');
    at = await inTown(known);
    check('« J’ai déjà un compte » : le menu, là où l’on se connecte', at.town && at.menu && !at.teach && await known.locator('#account button').first().isVisible(), JSON.stringify(at));
    await known.context().close();

    const old = await open({}, { v: 1, xp: 300, bag: {} });
    check('un compte avancé n’est pas interrompu', await old.evaluate(() => document.getElementById('teach').hidden));
    await old.context().close();

    const phone = await open({ ...devices['iPhone 13 landscape'], defaultBrowserType: undefined });
    await phone.tap('#teach-arms button[value=epee]');
    await phone.waitForFunction(() => !document.getElementById('lesson').hidden && document.getElementById('menu').hidden, null, { timeout: 30_000 });
    check('au téléphone, la consigne parle du pouce', (await phone.textContent('#lesson-say')).includes('pouce'));
    await phone.tap('#lesson-skip');
    await phone.waitForFunction(() => document.getElementById('lesson-title').textContent === 'Courir');
    const over = await phone.evaluate(() => { const box = (e) => e.getBoundingClientRect(); const a = box(document.getElementById('lesson')); return [...document.querySelectorAll('#pad button, #vitals, #flasks, #boss-name, #stick i')].filter((e) => { const b = box(e); return b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }).map((e) => e.id || e.dataset.press); });
    check('au téléphone, le bandeau ne couvre aucun bouton', !over.length, over.join());
    await phone.waitForTimeout(400);
    await phone.tap('#pad-menu');
    await phone.tap('#teach-close');
    at = await inTown(phone);
    check('au téléphone, quitter mène au bourg', landed(at), JSON.stringify(at));
    await phone.context().close();
  }
} finally {
  await browser.close();
  await web.close();
}
console.log(bad ? `${bad} échec(s)` : 'tout est bon');
process.exitCode = bad ? 1 : 0;
