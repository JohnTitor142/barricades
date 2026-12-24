// Dessin en formes simples. Le client n'invente aucune règle : il lit le monde et les formes de shared/.
import { Container, Graphics, Text } from 'pixi.js';
import { ATTACKS, BRUTE, activeZones, warnShape } from '../../shared/src/content/brute.ts';
import { HUNTER, MOVES } from '../../shared/src/content/hunter.ts';
import { attackPhase, chargeRatio, inRollIframes, isInvincible } from '../../shared/src/hunter.ts';
import { clamp, msOf, ticks } from '../../shared/src/math.ts';
import type { Shape } from '../../shared/src/shapes.ts';
import { ARENA, type World, isAirborne } from '../../shared/src/world.ts';

export interface Pose { hx: number; hy: number; bx: number; by: number }
export const poseOf = (w: World): Pose => ({ hx: w.hunter.x, hy: w.hunter.y, bx: w.boss.x, by: w.boss.y });

function trace(g: Graphics, s: Shape): Graphics {
  switch (s.kind) {
    case 'circle': return g.circle(s.x, s.y, s.r);
    case 'ring': return g.circle(s.x, s.y, (s.r1 + s.r2) / 2);
    case 'sector': return g.moveTo(s.x, s.y).arc(s.x, s.y, s.r, s.angle - s.half, s.angle + s.half).closePath();
    case 'rect': {
      const c = Math.cos(s.angle);
      const n = Math.sin(s.angle);
      const at = (l: number, side: number) => [s.x + c * l - n * side, s.y + n * l + c * side];
      return g.poly([...at(0, -s.halfWidth), ...at(s.length, -s.halfWidth), ...at(s.length, s.halfWidth), ...at(0, s.halfWidth)]);
    }
  }
}

function paint(g: Graphics, s: Shape, color: number, alpha: number): void {
  if (s.kind === 'ring') trace(g, s).stroke({ width: s.r2 - s.r1, color, alpha });
  else trace(g, s).fill({ color, alpha }).stroke({ width: 2, color, alpha: Math.min(1, alpha * 2) });
}

export function createRenderer(stage: Container) {
  const world = new Container();
  const floor = new Graphics();
  const g = new Graphics();
  const over = new Graphics(); // débogage
  const texts = new Container();
  world.addChild(floor, g, over, texts);
  stage.addChild(world);

  floor.rect(0, 0, ARENA.w, ARENA.h).fill(0x2b241e);
  for (let x = 0; x < ARENA.w; x += 80) for (let y = 0; y < ARENA.h; y += 80) {
    if ((x / 80 + y / 80) % 2) floor.rect(x, y, 80, 80).fill(0x2f2822);
  }
  floor.rect(0, 0, ARENA.w, ARENA.h).stroke({ width: 10, color: 0x6b5a48 });

  const numbers: { text: Text; age: number }[] = [];
  const sparks: { x: number; y: number; vx: number; vy: number; age: number; color: number }[] = [];
  let shake = 0;
  let bossFlash = 0;
  let playerFlash = 0;
  const view = { scale: 1, x: 0, y: 0 };

  return {
    view,
    resize(width: number, height: number): void {
      view.scale = Math.min(width / (ARENA.w + 20), (height - 150) / ARENA.h);
      view.x = (width - ARENA.w * view.scale) / 2;
      view.y = 90 + (height - 150 - ARENA.h * view.scale) / 2;
      world.scale.set(view.scale);
    },
    toWorld: (x: number, y: number) => ({ x: (x - view.x) / view.scale, y: (y - view.y) / view.scale }),
    bossHit(x: number, y: number, damage: number, heavy: boolean): void {
      const text = new Text({ text: String(damage), style: { fill: heavy ? 0xffd166 : 0xffffff, fontSize: heavy ? 30 : 22, fontWeight: 'bold', stroke: { color: 0x000000, width: 4 } } });
      text.anchor.set(0.5);
      text.position.set(x, y);
      texts.addChild(text);
      numbers.push({ text, age: 0 });
      for (let i = 0; i < (heavy ? 22 : 10); i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 80 + Math.random() * (heavy ? 320 : 180);
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, color: 0xc0392b });
      }
      bossFlash = 0.1;
      shake = Math.max(shake, heavy ? 10 : 4);
    },
    hurt(): void { playerFlash = 0.25; shake = Math.max(shake, 12); },
    quake(amount: number): void { shake = Math.max(shake, amount); },

    /** alpha : part du tick écoulée, pour lisser entre deux pas (« interpolation »). */
    draw(w: World, prev: Pose, alpha: number, dt: number, debug: boolean): void {
      const h = w.hunter;
      const b = w.boss;
      const lerp = (a: number, z: number) => (Math.abs(z - a) > 60 ? z : a + (z - a) * alpha); // réapparition : pas de glissade
      const hx = lerp(prev.hx, h.x);
      const hy = lerp(prev.hy, h.y);
      const bx = lerp(prev.bx, b.x);
      const by = lerp(prev.by, b.y);
      shake = Math.max(0, shake - dt * 40);
      world.position.set(view.x + (Math.random() - 0.5) * shake, view.y + (Math.random() - 0.5) * shake);
      g.clear();
      over.clear();

      // Annonce au sol, qui se remplit jusqu'à l'impact ; elle change de couleur quand la zone est figée.
      const run = b.run;
      if (run) {
        const def = ATTACKS[run.id];
        const ms = msOf(b.t);
        if (ms < def.warn) {
          const color = ms < def.lock ? 0xc98a2b : 0xd8432f;
          paint(g, warnShape(run), color, 0.1 + 0.3 * (ms / def.warn));
        }
        for (const z of activeZones(run, ms)) paint(g, z.shape, 0xff5a36, 0.75);
      }

      // Boss
      const air = isAirborne(b);
      const lift = air ? Math.sin(clamp((msOf(b.t) - ATTACKS.slam.lock) / (ATTACKS.slam.warn - ATTACKS.slam.lock), 0, 1) * Math.PI) * 120 : 0;
      g.ellipse(bx, by + 10, BRUTE.radius * (air ? 0.7 : 1), BRUTE.radius * (air ? 0.45 : 0.8)).fill({ color: 0x000000, alpha: 0.4 });
      const winding = run && msOf(b.t) < ATTACKS[run.id].warn;
      const tremble = winding && run.id === 'charge' ? (Math.random() - 0.5) * 6 : 0;
      const cx = bx + tremble;
      const cy = by - lift;
      const skin = bossFlash > 0 ? 0xffffff : b.state === 'stunned' ? 0x6f7f95 : 0x7a4a63;
      const size = BRUTE.radius * (1 + lift / 600);
      const f = b.facing;
      g.circle(cx, cy, size).fill(skin).stroke({ width: 4, color: 0x2a1420 });
      // Épaule armée en arrière pendant l'annonce du balayage, puis le bras traverse.
      const arm = winding && run.id === 'sweep' ? f - 2.3 : run?.id === 'sweep' ? f + 1.6 : f - 1.2;
      g.circle(cx + Math.cos(arm) * size, cy + Math.sin(arm) * size, winding && run.id === 'sweep' ? 26 : 20).fill(0x5b3247).stroke({ width: 3, color: 0x2a1420 });
      g.circle(cx + Math.cos(f + 1.2) * size, cy + Math.sin(f + 1.2) * size, 20).fill(0x5b3247).stroke({ width: 3, color: 0x2a1420 });
      for (const s of [-0.35, 0.35]) g.circle(cx + Math.cos(f + s) * size * 0.65, cy + Math.sin(f + s) * size * 0.65, 6).fill(0xffd166);
      if (b.state === 'stunned') {
        for (let i = 0; i < 3; i++) {
          const a = w.tick / 12 + (i * Math.PI * 2) / 3;
          g.star(cx + Math.cos(a) * 30, cy - size + Math.sin(a) * 8, 5, 9, 4).fill(0xffe28a);
        }
      }

      // Joueur
      if (h.action !== 'dead') {
        const rolling = h.action === 'roll';
        const flash = playerFlash > 0;
        const r = HUNTER.radius * (rolling ? 0.82 : 1);
        g.ellipse(hx, hy + 5, r, r * 0.8).fill({ color: 0x000000, alpha: 0.4 });
        g.circle(hx, hy, r).fill({ color: flash ? 0xff6b5a : 0x4a7fc1, alpha: rolling ? 0.6 : h.grace > 0 && w.tick % 8 < 4 ? 0.45 : 1 }).stroke({ width: 3, color: 0x152238 });
        if (rolling) g.moveTo(hx - h.dirX * 34, hy - h.dirY * 34).lineTo(hx - h.dirX * 16, hy - h.dirY * 16).stroke({ width: 8, color: 0x9bb8dc, alpha: 0.4 });
        else {
          // Épée : reculée pendant la préparation, balaie l'arc pendant la phase active.
          const m = h.move ? MOVES[h.move] : null;
          const phase = attackPhase(h);
          let angle = h.facing + 1.1;
          let length = 38;
          if (m) {
            length = m.reach;
            if (phase === 'windup' || phase === 'charge') angle = h.facing + m.halfAngle * Math.min(1, h.t / ticks(m.windup)) * 1.4;
            else if (phase === 'active') {
              const k = (h.t - ticks(m.windup)) / ticks(m.active);
              angle = h.facing + m.halfAngle - 2 * m.halfAngle * k;
              g.moveTo(hx, hy).arc(hx, hy, m.reach, angle, h.facing + m.halfAngle).closePath().fill({ color: 0xfff3d6, alpha: 0.35 });
            } else angle = h.facing - m.halfAngle;
          }
          const charge = chargeRatio(h);
          g.moveTo(hx + Math.cos(angle) * r, hy + Math.sin(angle) * r).lineTo(hx + Math.cos(angle) * length, hy + Math.sin(angle) * length)
            .stroke({ width: h.move === 'heavy' || h.move === 'finisher' ? 9 : 6, color: charge >= 1 ? 0xffd166 : 0xd9dde3 });
          if (charge > 0) g.circle(hx, hy, r + 6 + charge * 8).stroke({ width: 3, color: 0xffd166, alpha: 0.3 + 0.7 * charge });
          g.circle(hx + Math.cos(h.facing) * 9, hy + Math.sin(h.facing) * 9, 4).fill(0xf1e3c6);
        }
      }

      if (debug) { // la vérité de la simulation : positions du tick (sans lissage), corps et zones
        over.circle(h.x, h.y, HUNTER.radius).stroke({ width: 2, color: isInvincible(h) ? 0x3ff0ff : 0x55ff55 });
        if (inRollIframes(h)) over.circle(h.x, h.y, HUNTER.radius + 6).fill({ color: 0x3ff0ff, alpha: 0.35 });
        if (!air) over.circle(b.x, b.y, BRUTE.radius).stroke({ width: 2, color: 0x55ff55 });
        if (h.move && attackPhase(h)) {
          const m = MOVES[h.move];
          trace(over, { kind: 'sector', x: h.x, y: h.y, r: m.reach, angle: h.facing, half: m.halfAngle })
            .stroke({ width: 2, color: attackPhase(h) === 'active' ? 0xffff00 : 0x777744 });
        }
        if (run) for (const z of activeZones(run, msOf(b.t))) {
          if (z.shape.kind === 'ring') {
            over.circle(z.shape.x, z.shape.y, z.shape.r1).stroke({ width: 2, color: 0xff00ff });
            over.circle(z.shape.x, z.shape.y, z.shape.r2).stroke({ width: 2, color: 0xff00ff });
          } else trace(over, z.shape).stroke({ width: 2, color: 0xff00ff });
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.age > 0.35) sparks.splice(i, 1);
        else g.circle(s.x, s.y, 4 * (1 - s.age / 0.35)).fill(s.color);
      }
      for (let i = numbers.length - 1; i >= 0; i--) {
        const n = numbers[i];
        n.age += dt;
        n.text.y -= 40 * dt;
        n.text.alpha = 1 - n.age / 0.8;
        if (n.age > 0.8) { n.text.destroy(); numbers.splice(i, 1); }
      }
      bossFlash -= dt;
      playerFlash -= dt;
    },
  };
}
