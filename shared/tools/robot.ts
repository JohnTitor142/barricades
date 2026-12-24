// Un robot qui joue contre UNE attaque : sert aux tests d'esquive et à la mesure des fenêtres de roulade.
import { ATTACKS, BRUTE, SLAM, type AttackId } from '../src/content/brute.ts';
import { HUNTER } from '../src/content/hunter.ts';
import { idleInput, type Input } from '../src/hunter.ts';
import { msOf } from '../src/math.ts';
import { type GameEvent, type World, createWorld, startAttack, step } from '../src/world.ts';

/** Monde prêt : joueur à `gap` px (bord à bord) à gauche du boss, qui commence l'attaque demandée. */
export function duel(id: AttackId, gap: number): World {
  const w = createWorld(1);
  w.passive = true;
  w.boss.x = 800;
  w.hunter.x = 800 - BRUTE.radius - HUNTER.radius - gap;
  startAttack(w, id);
  return w;
}

/** Joue jusqu'à la fin de l'attaque ; policy(ms depuis le début) donne les intentions. */
export function play(w: World, policy: (ms: number, w: World) => Input): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < 600 && w.boss.state === 'attack'; i++) events.push(...step(w, policy(msOf(w.boss.t), w)));
  return events;
}

export const wasHit = (events: GameEvent[]): boolean => events.some((e) => e.type === 'hurt');

export const REACTION = 250;

/** Saut : une fois la zone figée et vue, sortir de l'ombre à pied (vers l'arrière). Sinon : rien. */
export function approach(ms: number, w: World): Input {
  const run = w.boss.run!;
  const inShadow = Math.hypot(w.hunter.x - run.tx, w.hunter.y - run.ty) < SLAM.radius + HUNTER.radius + 4;
  return run.id === 'slam' && ms >= ATTACKS.slam.lock + REACTION && inShadow ? { ...idleInput(), mx: -1 } : idleInput();
}

/** Roulade appuyée à pressMs dans la direction (mx, my) : touché ou non ? */
export function rollAt(id: AttackId, gap: number, pressMs: number, mx: number, my: number): boolean {
  let pressed = false;
  return wasHit(play(duel(id, gap), (ms, w) => {
    const input = approach(ms, w);
    if (!pressed && ms >= pressMs) { pressed = true; return { ...input, mx, my, roll: true }; }
    return input;
  }));
}

export const attackLength = (id: AttackId): number => ATTACKS[id].warn + ATTACKS[id].active;
