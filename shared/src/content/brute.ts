// Le premier boss (mannequin de P0) : 3 attaques annoncées. Une attaque = des données + des formes qui ne
// dépendent que de (début, position, angle, cible, temps écoulé) : au réseau (P1), le serveur n'enverra que ça.
import { clamp } from '../math.ts';
import type { Shape } from '../shapes.ts';

export const BRUTE = {
  radius: 55,
  hp: 1500,
  speed: 90,
  turn: 3.2, // rad/s
  restMs: [600, 1200] as const, // pause entre deux attaques
};

export type AttackId = 'sweep' | 'slam' | 'charge';

export interface BossAttack {
  name: string;
  warn: number; // annonce avant que ça fasse mal (ms)
  lock: number; // jusqu'à ce moment le boss suit sa cible ; ensuite la zone est figée
  active: number;
  recovery: number; // fenêtre de punition
  range: [number, number]; // distances (bord à bord) auxquelles le boss la choisit
}

export const ATTACKS: Record<AttackId, BossAttack> = {
  sweep: { name: 'Balayage', warn: 700, lock: 450, active: 150, recovery: 850, range: [0, 110] },
  slam: { name: 'Saut écrasant', warn: 1200, lock: 300, active: 800, recovery: 900, range: [0, 700] },
  charge: { name: 'Charge', warn: 1000, lock: 600, active: 780, recovery: 900, range: [160, 900] },
};

export const SWEEP = { radius: 175, halfAngle: (110 * Math.PI) / 180, damage: 25 };
export const SLAM = { radius: 100, damage: 35, waveMs: [100, 800] as const, waveTo: 420, waveWidth: 30, waveDamage: 20 };
export const CHARGE = { speed: 900, damage: 30, stunMs: 2500 };

/** Attaque en cours. ms = temps écoulé depuis son début. */
export interface AttackRun {
  id: AttackId;
  x: number; // position du boss au début
  y: number;
  angle: number;
  tx: number; // point visé (saut)
  ty: number;
  length: number; // charge : longueur du trajet (s'arrête au mur)
  wall: boolean; // charge : finit dans un mur -> assommé
}

export interface Zone {
  part: string; // une partie ne touche qu'une fois par attaque
  damage: number;
  shape: Shape;
}

export const chargeTravel = (run: AttackRun): number => (run.length / CHARGE.speed) * 1000;

/** Durée de la phase active (la charge s'arrête plus tôt contre un mur). */
export const activeMs = (run: AttackRun): number => (run.id === 'charge' ? chargeTravel(run) : ATTACKS[run.id].active);

/** Ce qui fait mal à l'instant ms. */
export function activeZones(run: AttackRun, ms: number): Zone[] {
  const since = ms - ATTACKS[run.id].warn;
  if (since < 0 || since >= activeMs(run)) return [];
  switch (run.id) {
    case 'sweep':
      return [{ part: 'sweep', damage: SWEEP.damage, shape: { kind: 'sector', x: run.x, y: run.y, r: SWEEP.radius, angle: run.angle, half: SWEEP.halfAngle } }];
    case 'slam': {
      const zones: Zone[] = [];
      const [from, to] = SLAM.waveMs;
      if (since < from) zones.push({ part: 'impact', damage: SLAM.damage, shape: { kind: 'circle', x: run.tx, y: run.ty, r: SLAM.radius } });
      else {
        const k = clamp((since - from) / (to - from), 0, 1);
        const r = SLAM.radius + (SLAM.waveTo - SLAM.radius) * k;
        zones.push({ part: 'wave', damage: SLAM.waveDamage, shape: { kind: 'ring', x: run.tx, y: run.ty, r1: r - SLAM.waveWidth, r2: r } });
      }
      return zones;
    }
    case 'charge': {
      const d = (since / 1000) * CHARGE.speed;
      return [{ part: 'charge', damage: CHARGE.damage, shape: { kind: 'circle', x: run.x + Math.cos(run.angle) * d, y: run.y + Math.sin(run.angle) * d, r: BRUTE.radius } }];
    }
  }
}

/** Zone annoncée au sol pendant la préparation. */
export function warnShape(run: AttackRun): Shape {
  switch (run.id) {
    case 'sweep':
      return { kind: 'sector', x: run.x, y: run.y, r: SWEEP.radius, angle: run.angle, half: SWEEP.halfAngle };
    case 'slam':
      return { kind: 'circle', x: run.tx, y: run.ty, r: SLAM.radius };
    case 'charge':
      return { kind: 'rect', x: run.x, y: run.y, angle: run.angle, length: run.length, halfWidth: BRUTE.radius };
  }
}
