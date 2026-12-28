// Planche des gestes d'une arme, dans le vrai jeu : une ligne par coup, de la préparation à la récupération. Un coup qui se charge a une
// ligne par palier (0 à 3) : on y lit la pose tenue bouton enfoncé, puis la frappe qui en part.
// « corps » à la place des coups : courses, arrêt, roulades, coup reçu, garde.
// node tools/gestes.mjs <epee|lames|lance|arc> <sortie.png> [coup,coup…] [angle de vue en degrés : 90 = de profil] [largeur visible en m] [paliers, ex. 0,3]
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const [id, out, some = '', angle = '60', wide = '8', levels = '0,1,2,3'] = process.argv.slice(2);
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false, hmr: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 320 } });
  page.on('pageerror', (e) => console.error('ERREUR DE PAGE', e.message));
  await page.goto(`${server.resolvedUrls.local[0]}?bourg=non`, { timeout: 120_000 });
  await page.waitForFunction(() => { const why = document.getElementById('error')?.textContent; if (why && !window.maquette3d) throw new Error(why); return window.maquette3d; }, null, { timeout: 90_000 });
  const rows = await page.evaluate(([id, some, angle, wide, levels]) => {
    const m = window.maquette3d;
    m.stop();
    m.pick(id);
    document.getElementById('auto').checked = false;
    document.getElementById('training').checked = true;
    document.getElementById('mood').checked = false; // son halo cache la pose
    document.getElementById('mood').dispatchEvent(new Event('change'));
    const canvas = document.getElementById('view');
    const rows = [];
    const stage = m.view.stage.bind(m.view);
    m.view.stage = () => {}; // le jeu ne reprend pas la main sur la caméra
    /** Cadre le chasseur, d'un coup : la caméra du jeu est amortie. */
    const aim = () => {
      const shot = { at: m.hero.pos.clone().setY(1.4), yaw: (angle * Math.PI) / 180, tilt: 8, view: wide };
      stage(shot);
      Object.assign(m.view.now, { yaw: shot.yaw, tilt: shot.tilt, view: wide });
      Object.assign(m.view, { height: shot.at.y, raise: 0, side: 0 });
      m.view.anchor.copy(shot.at).setY(0);
      m.view.camera.fov = 45;
    };
    const { weapon } = m.hero;
    if (some === 'corps') {
      const input = (more) => ({ mx: 0, my: 0, leftHeld: false, ...more });
      const scenes = [
        ['course', false, input({ my: -1 }), {}, 560], ['sprint', false, input({ my: -1, sprint: true }), {}, 440], ['repos', true, input({}), {}, 1500], ['arme sortie', true, input({ my: -1 }), {}, 720],
        ['roulade', false, input({}), { action: 'roll', dirX: 0, dirY: -1 }, 500], ['roulade armée', true, input({}), { action: 'roll', dirX: 0, dirY: -1 }, 500], ['touché', true, input({}), { action: 'hurt', dirX: 0, dirY: 1 }, 350], ['touché, arme rangée', false, input({}), { action: 'hurt', dirX: 0, dirY: 1 }, 350],
        ...[true, false].flatMap((out) => [['à terre', out, input({}), { action: 'felled', dirX: 0, dirY: 1 }, 1600], ['faux pas', out, input({}), { action: 'stumble', dirX: 0, dirY: -1 }, 850], ['essoufflé', out, input({}), { action: 'winded' }, 1000]]),
        ['mort', false, input({}), { action: 'dead', hp: 0, dirX: 0, dirY: 1 }, 1600],
        ...(weapon.guard ? [['garde', true, input({ rightHeld: true }), {}, 400], ['coup bloqué', true, input({ rightHeld: true }), { action: 'guard', t: 30, slide: 11, dirX: 0, dirY: 1 }, 420], ['garde parfaite', true, input({ rightHeld: true }), { action: 'guard', t: 30, parried: true, riposte: 60 }, 360]] : []),
      ];
      for (const [name, drawn, keys, state, ms] of scenes) {
        m.place(0, 0, 0, -30, 0);
        m.play({ ...keys, aim: -Math.PI / 2 });
        Object.assign(m.hero.h, { drawn, facing: -Math.PI / 2 });
        for (let i = 0; i < 50; i++) { Object.assign(m.sim, { x: 0, y: -60 }); m.step(1000 / 60); } // lancé, ou en place
        Object.assign(m.hero.h, { t: 0, stamina: 100, ...state });
        const shots = [];
        for (let i = 0, k = 0; k < 8; i++) {
          m.step(1000 / 60);
          if ((i * 1000) / 60 < (k * ms) / 8) continue;
          k++;
          aim();
          m.advance(1);
          shots.push([`${name} · ${Math.round((i * 1000) / 60)} ms`, canvas.toDataURL('image/jpeg', 0.9)]);
        }
        rows.push(shots);
      }
      return rows;
    }
    for (const [name, move] of Object.entries(weapon.moves)) {
      if (some && !some.split(',').includes(name)) continue;
      for (const level of move.charges ? levels : [0]) {
        const hold = level ? weapon.charge.at[level] + 330 : 0; // le temps de prendre la pose du palier
        const end = move.windup + move.hits.at(-1).to;
        const middle = move.hits.length > 1 ? move.hits.flatMap((h, i) => (i ? [move.windup + (move.hits[i - 1].to + h.from) / 2, move.windup + h.to] : [move.windup + h.to])) : [move.windup + move.hits[0].to];
        const when = [move.windup * 0.45, move.windup - 20, ...(hold ? [move.windup + hold * 0.5, move.windup + hold - 20] : []), hold + move.windup + (move.hits[0].from + move.hits[0].to) / 2, ...middle.map((t) => hold + t), hold + end + 150, hold + end + move.recovery * 0.5];
        m.place(0, 0, 0, -30, 0);
        m.play({ leftHeld: hold > 0 });
        Object.assign(m.hero.h, { action: 'attack', move: name, drawn: true, facing: -Math.PI / 2, t: 0, charge: 0, stamina: 100 });
        const shots = [];
        for (let ms = 0; when.length && ms < 9000; ms += 1000 / 60) {
          if (hold && ms > move.windup + hold) m.play({ leftHeld: false });
          Object.assign(m.sim, { x: 0, y: -60 }); // il ne s'approche pas
          m.step(1000 / 60);
          if (ms < when[0]) continue;
          when.shift();
          aim();
          m.advance(1);
          shots.push([`${name}${level ? ` palier ${level}` : ''} · ${Math.round(ms)} ms`, canvas.toDataURL('image/jpeg', 0.9)]);
        }
        rows.push(shots);
      }
    }
    return rows;
  }, [id, some, Number(angle), Number(wide), levels.split(',').map(Number)]);
  const most = Math.max(...rows.map((r) => r.length));
  const sheet = await browser.newPage({ viewport: { width: 240 * Math.min(8, most), height: 200 } });
  await sheet.setContent(`<body style="margin:0;background:#222">${rows.map((r) => `<div style="display:flex;flex-wrap:wrap;margin-bottom:6px">${r.map(([label, url]) => `<figure style="margin:0;width:240px"><img src="${url}" style="width:100%;display:block"><figcaption style="font:11px sans-serif;color:#eee">${label}</figcaption></figure>`).join('')}</div>`).join('')}`);
  await sheet.screenshot({ path: out, fullPage: true });
} finally {
  await browser.close();
  await server.close();
}
