// Un robot combat dans la maquette 3D : il esquive, puis place le meilleur enchaînement qui tient avant le danger suivant.
// Deux joueurs types : « preshot » lance sa charge dès que le coup du monstre est passé, « réaction » attend l'ouverture
// puis 250 ms.   node tools/duel.mjs [vouivre|behemoth] [secondes simulées]
// Il connaît les temps des attaques : c'est un très bon joueur, donc une borne haute.
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { CHARGE, MOVES, NEXT } from '../shared/src/content/greatsword.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const foe = process.argv[2] ?? 'vouivre';
const seconds = Number(process.argv[3] ?? 300);
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const runs = await Promise.all(['preshot', 'preshot', 'réaction', 'réaction'].map(async (style) => {
    const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
    page.on('pageerror', (e) => console.log('ERREUR', e.message));
    await page.goto(`${server.resolvedUrls.local[0]}maquette3d.html`);
    await page.waitForFunction(() => window.maquette3d, null, { timeout: 40_000 });
    return page.evaluate(({ foe, seconds, style, CHARGE, MOVES, NEXT }) => {
      const m = window.maquette3d;
      const T = 1000 / 60;
      const cost = (id, l) => MOVES[id].windup + CHARGE.at[l] + 34 + MOVES[id].hits.at(-1).to + MOVES[id].chain;
      const START = { range: ['draw', 'sweep'], sorti: ['chop', 'sweep'] };
      const plan = (budget, from) => {
        let top = { damage: 0, seq: [] };
        for (const id of START[from] ?? [NEXT[from].left, NEXT[from].right]) for (const level of MOVES[id].charges ? [0, 1, 2, 3] : [0]) {
          const left = budget - cost(id, level);
          if (left < 0) continue;
          const rest = plan(left, id);
          const damage = rest.damage + MOVES[id].hits.reduce((a, x) => a + MOVES[id].damage * x.power * CHARGE.power[level], 0);
          if (damage > top.damage) top = { damage, seq: [{ id, level }, ...rest.seq] };
        }
        return top;
      };
      const FIRST = foe === 'vouivre' ? 800 : 1350; // premier impact le plus rapide de ce monstre
      m.stop();
      m.choose(foe);
      const full = m.state().hp;
      let t = 0;
      let taken = 0;
      let last = m.hero.h.hp;
      let goal = 0; // niveau de charge visé
      const levels = [0, 0, 0, 0];
      const moves = {};
      const seen = {};
      let prev;
      for (; t < seconds * 1000 && !m.state().over; t += T) {
        const s = m.state();
        const h = m.hero.h;
        if (h.hp < last) taken += last - h.hp;
        last = h.hp;
        if (s.attack && s.attack !== prev) seen[s.attack] = (seen[s.attack] ?? 0) + 1;
        prev = s.attack;
        const after = (s.attack ? s.total - s.time + 1200 : Math.max(0, s.cooldown)) + FIRST;
        const danger = s.active?.map(([a]) => a - s.time).find((x) => x > -60) ?? after;
        const pos = m.hero.pos;
        let best = null;
        for (const part of m.parts()) for (const d of part.discs) {
          if (d.y - d.r > 3.3) continue;
          const gap = Math.hypot(d.x - pos.x, d.z - pos.z) - d.r;
          const score = gap - (part.factor > 1 && (Math.max(0, gap - 2.5) / 4.2) * 1000 + 900 < danger ? 20 : 0); // la tête, s'il a le temps d'y aller
          if (!best || score < best.score) best = { score, gap, x: d.x - pos.x, z: d.z - pos.z };
        }
        const boss = m.boss();
        const to = best ?? { gap: 99, x: boss.x - pos.x, z: boss.z - pos.z };
        const len = Math.hypot(to.x, to.z) || 1;
        const input = { mx: 0, my: 0, aim: Math.atan2(to.z, to.x) };
        const busy = h.action === 'attack';
        const open = style === 'preshot' || !s.attack || s.time >= s.active.at(-1)[1] + 250;
        if (danger < 175 && danger > 60 && h.action !== 'roll') Object.assign(input, { roll: true, mx: to.x / len, my: to.z / len });
        else if (busy && (s.phase === 'windup' || s.phase === 'charge')) input.leftHeld = goal > 0 && (h.charge * T) < CHARGE.at[goal] + T;
        else if (to.gap > 2.5) Object.assign(input, { mx: to.x / len, my: to.z / len, sprint: to.gap > 9 });
        else if (open) {
          const wait = busy ? Math.max(0, MOVES[h.move].windup + MOVES[h.move].hits.at(-1).to + MOVES[h.move].chain - h.t * T) : 0;
          // Le meilleur enchaînement qui laisse encore rouler avant le danger ; il n'en joue que le premier coup, puis recalcule.
          const { seq } = plan(danger - 200 - wait, busy ? h.move : h.drawn ? 'sorti' : 'range');
          if (seq.length && wait < 100 && h.action !== 'hurt') {
            const [{ id, level }] = seq;
            goal = level;
            Object.assign(input, id === 'sweep' || id === 'rise' ? { right: true } : { left: true, leftHeld: level > 0 });
          }
        }
        const n = m.struck.length;
        m.play(input);
        m.step(T);
        if (m.struck.length > n) { levels[m.state().level]++; moves[h.move] = (moves[h.move] ?? 0) + 1; }
      }
      const by = {};
      for (const x of m.struck) {
        const id = x.attack ?? 'entre deux';
        (by[id] ??= { hits: 0, damage: 0, head: 0 }).hits++;
        by[id].damage += x.damage;
        if (x.part === 'tête') by[id].head++;
      }
      const end = m.state();
      return { style, seconds: t / 1000, dealt: full - end.hp, full, taken, lives: end.lives, over: end.over, seen, by, levels, moves, preshots: end.preshots, top: Math.max(0, ...m.struck.map((x) => x.damage)) };
    }, { foe, seconds, style, CHARGE, MOVES, NEXT });
  }));
  for (const r of runs) {
    console.log(`${r.style} · ${Math.round(r.seconds)} s : ${r.dealt}/${r.full} PV, ${(r.dealt / r.seconds).toFixed(1)} dégâts/s, reçu ${r.taken}, vies ${r.lives}, ${r.over ?? 'pas fini'} · touches par niveau de charge 0/1/2/3 : ${r.levels.join('/')} ${JSON.stringify(r.moves)} · preshots ${r.preshots} · plus gros coup ${r.top}`);
    for (const [id, x] of Object.entries(r.by)) {
      const n = r.seen[id];
      console.log(`   ${id.padEnd(11)} ${n ? `vue ${n} fois : ${(x.hits / n).toFixed(1)} coups et ${Math.round(x.damage / n)} dégâts par attaque` : `${x.hits} coups, ${x.damage} dégâts`} (tête : ${x.head})`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
