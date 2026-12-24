// Le monstre de la maquette (création originale) : squelette, poses, et 4 attaques décrites par des poses clés.
// Repère du monstre : x = devant, y = sa droite, z = haut.
import { type Ball, type V, limb } from './raster.ts';

export interface Pose {
  crouch: number; // 0 debout, 1 ramassé
  twist: number; // torsion du buste (rad, + = vers sa droite)
  headYaw: number;
  headPitch: number; // - = tête basse, cornes en avant
  jaw: number;
  handR: V; // position de la patte avant droite
  handL: V;
  tail: number; // angle de la queue (rad, + = vers sa droite)
  tailLift: number; // 0 au sol, 1 dressée
  forward: number; // avance du corps (px)
  height: number; // saut (px)
}

export const REST: Pose = { crouch: 0, twist: 0, headYaw: 0, headPitch: 0, jaw: 0.15, handR: [34, 30, 6], handL: [34, -30, 6], tail: 0, tailLift: 0.15, forward: 0, height: 0 };

export function mix(a: Pose, b: Pose, k: number): Pose {
  const n = (x: number, y: number) => x + (y - x) * k;
  const v = (x: V, y: V): V => [n(x[0], y[0]), n(x[1], y[1]), n(x[2], y[2])];
  return { crouch: n(a.crouch, b.crouch), twist: n(a.twist, b.twist), headYaw: n(a.headYaw, b.headYaw), headPitch: n(a.headPitch, b.headPitch),
    jaw: n(a.jaw, b.jaw), handR: v(a.handR, b.handR), handL: v(a.handL, b.handL), tail: n(a.tail, b.tail), tailLift: n(a.tailLift, b.tailLift),
    forward: n(a.forward, b.forward), height: n(a.height, b.height) };
}

export const SIZE = 1.45; // le squelette est décrit petit puis agrandi

/** Boules du monstre dans la pose donnée, tourné vers `facing`, posé en (x, y). */
export function build(p: Pose, x: number, y: number, facing: number, time: number): Ball[] {
  const balls: Ball[] = [];
  const breath = Math.sin(time / 420) * 1.2;
  const drop = p.crouch * 24;
  const up = (z: number) => z + p.height;
  const tw = (v: V): V => { // torsion du buste autour du milieu du dos
    const c = Math.cos(p.twist);
    const s = Math.sin(p.twist);
    return [-6 + (v[0] + 6) * c - v[1] * s, (v[0] + 6) * s + v[1] * c, v[2]];
  };
  const hips: V = [-30, 0, up(40 - drop * 0.9)];
  const belly: V = [-8, 0, up(42 - drop + breath * 0.5)];
  const chest = tw([14, 0, up(54 - drop + breath)]);
  limb(balls, hips, belly, 19, 21, 0);
  limb(balls, belly, chest, 21, 27, 0);
  limb(balls, [-24, 0, hips[2] - 9], [8, 0, belly[2] - 9], 12, 16, 1);
  for (let i = 0; i < 9; i++) { // échine hérissée
    const k = i / 8;
    const bx = -34 + k * 56;
    const top = bx < -8 ? hips[2] + 19 : hips[2] + 19 + (chest[2] - hips[2] + 8) * ((bx + 8) / 30);
    const at = tw([bx, 0, top]);
    limb(balls, at, [at[0] - 6, at[1], at[2] + 5 + k * 6 + p.crouch * 3], 3.2, 0.8, 3);
  }

  for (const s of [-1, 1]) { // pattes arrière : les pieds restent au sol (sauf en l'air)
    const hip: V = [-28, s * 15, hips[2] - 4];
    const foot: V = [-24, s * 24, up(4)];
    const knee: V = [-14 + p.crouch * 6, s * (27 + p.crouch * 6), (hip[2] + foot[2]) / 2 + 2];
    limb(balls, hip, knee, 11, 7.5, s < 0 ? 3 : 0);
    limb(balls, knee, foot, 7.5, 5.5, 0);
    for (let c = -1; c <= 1; c++) limb(balls, [foot[0] + 4, foot[1] + c * 4, foot[2]], [foot[0] + 11, foot[1] + c * 5, up(1.5)], 2.4, 0.8, 2);
  }

  for (const s of [-1, 1]) { // pattes avant, énormes
    const hand = s > 0 ? p.handR : p.handL;
    const shoulder = tw([14, s * 24, up(58 - drop + breath)]);
    const h: V = [hand[0], hand[1], up(hand[2])];
    const elbow: V = [(shoulder[0] + h[0]) / 2 - 10, (shoulder[1] + h[1]) / 2 + s * 10, (shoulder[2] + h[2]) / 2 + 3];
    balls.push({ p: shoulder, r: 16, m: 0 });
    limb(balls, shoulder, elbow, 13, 8.5, 0);
    limb(balls, elbow, h, 8.5, 11, 0);
    limb(balls, [shoulder[0] - 6, shoulder[1] + s * 6, shoulder[2] + 10], [shoulder[0] - 14, shoulder[1] + s * 13, shoulder[2] + 20], 5, 1, 2);
    const ahead = Math.atan2(h[1] - elbow[1], Math.max(8, h[0] - elbow[0])) * 0.5;
    for (let c = -1; c <= 1; c++) {
      const a = ahead + c * 0.42;
      limb(balls, [h[0] + Math.cos(a) * 7, h[1] + Math.sin(a) * 7, h[2]], [h[0] + Math.cos(a) * 20, h[1] + Math.sin(a) * 20, h[2] - 4], 3.6, 0.9, 2);
    }
  }

  const neck = tw([30, 0, up(56 - drop * 1.2 + breath)]);
  const yaw = p.twist + p.headYaw;
  const fx = Math.cos(yaw);
  const fy = Math.sin(yaw);
  const hp = p.headPitch;
  const head: V = [neck[0] + fx * 14, neck[1] + fy * 14, neck[2] + hp * 18];
  const at = (f: number, side: number, z: number): V => [head[0] + fx * f - fy * side, head[1] + fy * f + fx * side, head[2] + z + f * hp * 0.7];
  limb(balls, chest, head, 17, 13, 0);
  limb(balls, at(-4, 0, 6), [chest[0], chest[1], chest[2] + 22], 9, 7, 3);
  balls.push({ p: head, r: 14, m: 0 });
  limb(balls, at(8, 0, -1), at(19, 0, -3), 9, 6, 0); // museau
  limb(balls, at(6, 0, -7 - p.jaw * 4), at(17, 0, -8 - p.jaw * 11), 6, 3.5, 1); // mâchoire
  if (p.jaw > 0.45) limb(balls, at(10, 0, -6), at(15, 0, -7 - p.jaw * 4), 3.5, 2.5, 4);
  for (const s of [-1, 1]) {
    balls.push({ p: at(10.5, s * 7, 5), r: 2.6, m: 4 });
    limb(balls, at(0, s * 10, 8), at(-3, s * 25, 17), 6, 4.2, 2); // cornes : vers l'extérieur puis vers l'avant
    limb(balls, at(-3, s * 25, 17), at(16, s * 27, 24), 4.2, 0.9, 2);
    limb(balls, at(14, s * 3.5, -5), at(15, s * 4, -10 - p.jaw * 2), 1.8, 0.6, 2); // crocs
  }

  let from: V = [hips[0] - 14, 0, hips[2]];
  let angle = Math.PI;
  for (let i = 1; i <= 7; i++) {
    angle -= (p.tail / 7) * 1.6;
    const sway = Math.sin(time / 500 - i * 0.6) * 1.6 * (i / 7);
    const to: V = [from[0] + Math.cos(angle) * 12, from[1] + Math.sin(angle) * 12 + sway, up(Math.max(4, hips[2] - drop * 0.2 - i * 5 + p.tailLift * i * 11))];
    limb(balls, from, to, 12 - i * 1.25, 11 - i * 1.25, 0);
    if (i === 7) for (const s of [-1, 0, 1]) limb(balls, to, [to[0] + Math.cos(angle + s) * 9, to[1] + Math.sin(angle + s) * 9, to[2] + 3], 3, 0.8, 2);
    from = to;
  }

  const c = Math.cos(facing);
  const s = Math.sin(facing);
  for (const b of balls) {
    const bx = b.p[0] * SIZE + p.forward;
    const by = b.p[1] * SIZE;
    b.p = [x + bx * c - by * s, y + bx * s + by * c, b.p[2] * SIZE];
    b.r *= SIZE;
  }
  return balls;
}

export type AttackId = 'claw' | 'leap' | 'charge' | 'tail';

export type Zone =
  | { kind: 'sector'; r: number; from: number; to: number }
  | { kind: 'circle'; r: number; at: number }
  | { kind: 'rect'; length: number; half: number };

export interface Attack {
  name: string;
  tell: string; // ce qu'il faut lire (affiché après coup)
  keys: [number, Partial<Pose>][]; // [instant en ms, pose] ; ce qui n'est pas dit reste comme avant
  windup: number; // fin de la préparation
  strike: number; // fin de la frappe
  lock: number; // à partir d'ici le monstre ne se réoriente plus
  zone: Zone; // zone de dégâts, pour le développement seulement
}

export const ATTACKS: Record<AttackId, Attack> = {
  claw: {
    name: 'Revers de griffe', windup: 900, strike: 1060, lock: 650,
    tell: 'La tête suit la patte droite, le poids part à gauche, puis la patte monte loin en arrière.',
    zone: { kind: 'sector', r: 170, from: -1.2, to: 1.9 },
    keys: [[0, {}], [280, { headYaw: 0.55, twist: 0.15, handL: [30, -34, 6] }], [760, { twist: 0.6, handR: [-6, 40, 108], crouch: 0.2, jaw: 0.5, tail: -0.5 }],
      [900, { twist: 0.68, handR: [-12, 40, 120] }], [1060, { twist: -0.65, headYaw: -0.45, handR: [42, -30, 8], crouch: 0.45, tail: 0.6, jaw: 0.9 }],
      [1500, { handR: [40, -34, 5], headPitch: -0.4, jaw: 0.3 }], [2200, REST]],
  },
  leap: {
    name: 'Saut écrasant', windup: 1100, strike: 1500, lock: 800,
    tell: 'Tout le corps se ramasse, pattes avant écartées, la queue se dresse droite.',
    zone: { kind: 'circle', r: 116, at: 180 },
    keys: [[0, {}], [350, { crouch: 0.35, headPitch: -0.3, tailLift: 0.45 }], [900, { crouch: 1, headPitch: -0.55, handR: [30, 44, 5], handL: [30, -44, 5], tailLift: 1 }],
      [1100, { crouch: 1.1 }], [1300, { crouch: 0, height: 60, forward: 90, headPitch: 0.3, handR: [46, 30, 34], handL: [46, -30, 34], jaw: 0.9, tailLift: 0.3 }],
      [1500, { height: 0, forward: 180, crouch: 0.9, handR: [46, 38, 4], handL: [46, -38, 4], headPitch: -0.4 }],
      [2100, { headYaw: 0.3, jaw: 0.2, tailLift: 0 }], [2500, { headYaw: -0.3 }], [3000, { ...REST, forward: 180 }]],
  },
  charge: {
    name: 'Charge', windup: 1150, strike: 1750, lock: 900,
    tell: 'La tête descend, cornes en avant, la patte droite gratte deux fois le sol, la queue fouette.',
    zone: { kind: 'rect', length: 340, half: 60 },
    keys: [[0, {}], [300, { headPitch: -0.75, crouch: 0.25, tailLift: 0.55 }], [450, { handR: [52, 28, 16], tail: 0.6 }], [600, { handR: [14, 28, 5], tail: -0.6 }],
      [750, { handR: [52, 28, 16], tail: 0.6 }], [900, { handR: [14, 28, 5], tail: -0.6 }], [1150, { crouch: 0.6, headPitch: -0.95, handR: [30, 30, 6], tail: 0 }],
      [1300, { forward: 65, handR: [52, 28, 16], handL: [14, -30, 5] }], [1450, { forward: 135, handR: [14, 28, 5], handL: [52, -28, 16] }],
      [1600, { forward: 200, handR: [52, 28, 16], handL: [14, -30, 5] }], [1750, { forward: 260, handR: [46, 34, 5], handL: [46, -34, 5] }],
      [2200, { forward: 280, headPitch: 0.35, jaw: 0.8, crouch: 0.1 }], [3100, { ...REST, forward: 280 }]],
  },
  tail: {
    name: 'Coup de queue', windup: 850, strike: 1100, lock: 550,
    tell: 'Il regarde par-dessus son épaule gauche et la queue s’enroule du côté droit.',
    zone: { kind: 'sector', r: 180, from: 1.2, to: 5.1 },
    keys: [[0, {}], [300, { headYaw: -1.3, tailLift: 0.05 }], [750, { tail: 1.5, twist: -0.3, headYaw: -1.5, crouch: 0.35 }], [850, { tail: 1.65 }],
      [1100, { tail: -1.7, twist: 0.45, headYaw: 0.2, tailLift: 0.35 }], [1600, { tail: -1.4, twist: 0.2, crouch: 0.2 }], [2400, REST]],
  },
};

export const duration = (a: Attack): number => a.keys[a.keys.length - 1][0];

export function poseAt(a: Attack, ms: number): Pose {
  let prev: Pose = REST;
  let at = 0;
  for (const [t, partial] of a.keys) {
    const next: Pose = { ...prev, ...partial };
    if (ms <= t) {
      const k = t === at ? 1 : (ms - at) / (t - at);
      // Préparation : départ et arrivée en douceur. Frappe : accélération sèche.
      const eased = t > a.windup && t <= a.strike ? k * k : k * k * (3 - 2 * k);
      return mix(prev, next, eased);
    }
    prev = next;
    at = t;
  }
  return prev;
}
