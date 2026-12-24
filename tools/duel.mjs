// Un robot combat dans la maquette 3D : il esquive, puis frappe quand il a le temps. Il mesure ce que rapporte chaque
// attaque du monstre et la durée du combat.   node tools/duel.mjs [vouivre|behemoth] [secondes simulées]
// Il connaît les temps des attaques : c'est un très bon joueur, donc une borne haute.
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const foe = process.argv[2] ?? 'vouivre';
const seconds = Number(process.argv[3] ?? 240);
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const runs = await Promise.all([0, 1, 2].map(async () => {
    const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
    page.on('pageerror', (e) => console.log('ERREUR', e.message));
    await page.goto(`${server.resolvedUrls.local[0]}maquette3d.html`);
    await page.waitForFunction(() => window.maquette3d, null, { timeout: 40_000 });
    return page.evaluate(({ foe, seconds }) => {
      const m = window.maquette3d;
      const T = 1000 / 60;
      m.stop();
      m.choose(foe);
      const SWING = { light: 240 }; // préparation + active ; la roulade n'est possible qu'ensuite
      const full = m.state().hp;
      let t = 0;
      let taken = 0;
      let last = m.hero.h.hp;
      const seen = {};
      let prev;
      for (; t < seconds * 1000 && !m.state().over; t += T) {
        const s = m.state();
        const h = m.hero.h;
        if (h.hp < last) taken += last - h.hp;
        last = h.hp;
        if (s.attack && s.attack !== prev) seen[s.attack] = (seen[s.attack] ?? 0) + 1;
        prev = s.attack;
        // Prochain danger, en ms.
        const danger = s.active ? s.active.map(([a]) => a - s.time).find((x) => x > -60) ?? Infinity : 900;
        const pos = m.hero.pos;
        let best = null;
        for (const part of m.parts()) for (const d of part.discs) {
          if (d.y - d.r > 3.1) continue;
          const gap = Math.hypot(d.x - pos.x, d.z - pos.z) - d.r;
          const score = gap - (part.factor > 1 && (Math.max(0, gap - 1.9) / 6.5) * 1000 + 500 < danger ? 20 : 0); // la tête, s'il a le temps d'y aller
          if (!best || score < best.score) best = { score, gap, x: d.x - pos.x, z: d.z - pos.z };
        }
        const boss = m.boss();
        const to = best ?? { gap: 99, x: boss.x - pos.x, z: boss.z - pos.z };
        const aim = Math.atan2(to.z, to.x);
        const input = { mx: 0, my: 0, aim };
        const len = Math.hypot(to.x, to.z) || 1;
        if (danger < 175 && danger > 60 && h.action !== 'roll') Object.assign(input, { roll: true, mx: to.x / len, my: to.z / len });
        else if (to.gap > 1.9) Object.assign(input, { mx: to.x / len, my: to.z / len });
        else if (h.stamina > (h.action === 'attack' ? 12 : 60)) { // il reprend son souffle, puis dépense tout
          if (danger > 410 + 250 && h.move === 'light2') input.heavy = true; // coup final
          else if (danger > SWING.light + 250) input.light = true;
        }
        m.play(input);
        m.step(T);
      }
      const by = {};
      for (const x of m.struck) {
        const id = x.attack ?? 'entre deux';
        (by[id] ??= { hits: 0, damage: 0, head: 0 }).hits++;
        by[id].damage += x.damage;
        if (x.part === 'tête') by[id].head++;
      }
      return { seconds: t / 1000, dealt: full - m.state().hp, full, taken, lives: m.state().lives, over: m.state().over, seen, by };
    }, { foe, seconds });
  }));
  for (const r of runs) {
    console.log(`${Math.round(r.seconds)} s : ${r.dealt}/${r.full} PV, ${(r.dealt / r.seconds).toFixed(1)} dégâts/s, reçu ${r.taken}, vies ${r.lives}, ${r.over ?? 'pas fini'}`);
    for (const [id, x] of Object.entries(r.by)) {
      const n = r.seen[id];
      console.log(`   ${id.padEnd(11)} ${n ? `vue ${n} fois : ${(x.hits / n).toFixed(1)} coups et ${Math.round(x.damage / n)} dégâts par attaque` : `${x.hits} coups, ${x.damage} dégâts`} (tête : ${x.head})`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
