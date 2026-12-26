// Lisibilité des chasseurs : captures à l'échelle réelle (écran 1920 x 1080) et mesures en pixels du jeu.
// node tools/lisibilite.mjs <dossier_sortie> [réglages JSON, ex. '{"res":"720","view-width":"38"}']
// Pour chaque arme : planche de 4 poses (rangée de face et de dos, sortie de face et de côté), agrandie sans lissage.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? 'captures';
const settings = JSON.parse(process.argv[3] ?? '{}');
mkdirSync(out, { recursive: true });
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto(`${server.resolvedUrls.local[0]}?bourg=non`);
  await page.waitForFunction(() => window.maquette3d, null, { timeout: 90_000 });
  await page.evaluate((settings) => {
    window.maquette3d.stop();
    document.getElementById('auto').checked = false;
    for (const [id, value] of Object.entries(settings)) {
      const el = document.getElementById(id);
      if (typeof value === 'boolean') el.checked = value; else el.value = value;
      el.dispatchEvent(new Event('change'));
    }
  }, settings);
  const shoot = async (weapon, facing, drawn) => {
    await page.evaluate(([weapon, facing, drawn]) => {
      const m = window.maquette3d;
      m.pick(weapon);
      m.play({});
      for (let i = 0; i < 40; i++) { // le temps que l'animation s'installe
        m.place(0, 15, 0, 0, 0);
        Object.assign(m.hero.h, { drawn, facing });
        m.step(1000 / 60);
      }
    }, [weapon, facing, drawn]);
    await page.waitForTimeout(700); // au moins une image dessinée
  };
  for (const weapon of ['epee', 'lames', 'lance', 'arc']) {
    const poses = [[Math.PI / 2, false], [-Math.PI / 2, false], [Math.PI / 2, true], [0, true]];
    const shots = [];
    for (const [facing, drawn] of poses) {
      await shoot(weapon, facing, drawn);
      if (!shots.length) await page.screenshot({ path: `${out}/${weapon}-ecran.png` });
      shots.push(await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => {
        const c = document.getElementById('view'); // même tick que le dessin : le tampon WebGL est effacé ensuite
        const { x, y, scale } = window.maquette3d.onScreen();
        const side = Math.round(6 * scale);
        const crop = Object.assign(document.createElement('canvas'), { width: side, height: side });
        crop.getContext('2d').drawImage(c, -Math.round(x * c.width - side / 2), -Math.round(y * c.height - side / 2));
        done({ url: crop.toDataURL(), side, scale, w: c.width, h: c.height });
      }))));
    }
    const { scale, w, h } = shots[0];
    console.log(`${weapon} : image ${w} x ${h}, ${scale.toFixed(1)} px/m, chasseur de 2,44 m = ${Math.round(2.44 * scale * Math.cos(24 * Math.PI / 180))} px de haut`);
    const sheet = await browser.newPage({ viewport: { width: 1920, height: 480 } });
    await sheet.setContent(`<body style="margin:0;display:flex">${shots.map((s) => `<img src="${s.url}" style="width:480px;image-rendering:pixelated">`).join('')}`);
    await sheet.screenshot({ path: `${out}/${weapon}.png` });
    await sheet.close();
  }
} finally {
  await browser.close();
  await server.close();
}
