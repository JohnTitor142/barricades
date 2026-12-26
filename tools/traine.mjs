// La traînée lumineuse à la pointe des armes : chaque coup de chaque arme en laisse une, à la bonne couleur, qui part bien de la pointe,
// ne descend pas vers la garde et s'efface. L'arc n'en a pas.
// node tools/traine.mjs [dossier de captures, ou -] [arme,arme]     (captures : de dos puis de côté, au milieu puis après la frappe)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { ARMS } from '../shared/src/content/arsenal.ts';
import { auraOf } from '../shared/src/content/elements.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out = '-', only = ''] = process.argv.slice(2);
if (out !== '-') mkdirSync(out, { recursive: true });
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false, hmr: false } });
await server.listen();
const browser = await chromium.launch();
let bad = 0;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', (e) => { bad++; console.error('ERREUR DE PAGE', e.message); });
  await page.goto(`${server.resolvedUrls.local[0]}?bourg=non`, { timeout: 120_000 });
  await page.waitForFunction(() => { const why = document.getElementById('error')?.textContent; if (why && !window.maquette3d) throw new Error(why); return window.maquette3d; }, null, { timeout: 90_000 });
  for (const [id, { kind, charge }] of Object.entries(ARMS)) {
    if (only && !only.split(',').includes(id)) continue;
    const { shots, faults, length } = await page.evaluate(([id, kind, photos]) => {
      const m = window.maquette3d;
      const tick = () => m.step(1000 / 60);
      m.stop();
      m.pick(id);
      document.getElementById('auto').checked = false;
      document.getElementById('training').checked = true;
      m.play({});
      const [shots, faults, length] = [[], [], new Set()];
      for (const [name, move] of Object.entries(m.hero.weapon.moves)) {
        const blades = kind === 'arc' ? 0 : kind === 'lames' ? 2 : 1;
        for (const yaw of photos ? [0, 1.57] : [0]) {
          m.place(0, 0, 0, -14, 0);
          Object.assign(m.view.goal, { yaw: yaw - Math.PI / 2, tilt: 16, view: 9 });
          Object.assign(m.view.now, m.view.goal);
          Object.assign(m.hero.h, { action: 'attack', move: name, drawn: true, facing: -Math.PI / 2, t: 0, charge: 0 });
          const seen = new Set();
          let [held, colors, after] = [0, new Set(), 0];
          const last = move.windup + move.hits.at(-1).to;
          const when = [last - 20, last + 90];
          for (let n = 0; n < 400 && m.hero.h.move === name; n++) {
            tick();
            for (const s of m.trails.live) {
              seen.add(s.bone.name);
              colors.add(`#${s.color.getHexString()}`);
              const hand = s.bone.getWorldPosition(s.points[0].tip.clone());
              const p = s.points.at(-1);
              if (p.t !== m.trails.clock - 1000 / 60) continue; // seulement un point de ce pas-ci : ensuite, la main a bougé
              const long = p.tip.distanceTo(hand);
              length.add(+long.toFixed(1));
              held = Math.max(held, p.back.length() / long);
            }
            const ms = (m.hero.h.t * 1000) / 60;
            if (photos && when.length && ms >= when[0]) { when.shift(); m.advance(1); shots.push(document.getElementById('view').toDataURL()); }
          }
          for (let n = 0; n < 60; n++) tick();
          after = m.trails.live.length;
          if (seen.size !== blades) faults.push(`${name} : ${seen.size} lame(s) au lieu de ${blades}`);
          if (held > 0.25) faults.push(`${name} : brille sur ${Math.round(held * 100)} % de la lame`);
          if (after) faults.push(`${name} : ne s'efface pas`);
          for (const c of colors) faults.color = c;
          if (colors.size > 1) faults.push(`${name} : ${colors.size} couleurs`);
        }
      }
      return { shots, faults: [...faults, ...(faults.color ? [`couleur ${faults.color}`] : [])], length: [...length] };
    }, [id, kind, out !== '-']);
    const color = kind === 'arc' ? undefined : `couleur ${charge ? auraOf(charge.kind).color : '#ffffff'}`;
    const wrong = faults.filter((f) => f !== color);
    if (color && !faults.includes(color)) wrong.push(`attendu : ${color}`);
    if (wrong.length) bad++;
    console.log(`${wrong.length ? 'NON' : 'ok '} ${id} : ${color ?? 'aucune traînée'}, pointe à ${length.join(' / ') || '-'} m ${wrong.join(' ; ')}`);
    if (out === '-') continue;
    const sheet = await browser.newPage({ viewport: { width: 1920, height: 270 * Math.ceil(shots.length / 4) } });
    await sheet.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap">${shots.map((s) => `<img src="${s}" style="width:480px;height:270px;image-rendering:pixelated">`).join('')}`);
    await sheet.screenshot({ path: `${out}/${id}.png` });
    await sheet.close();
  }
} finally {
  await browser.close();
  await server.close();
}
process.exitCode = bad ? 1 : 0;
