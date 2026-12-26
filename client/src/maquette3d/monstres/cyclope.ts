import * as THREE from 'three';
import { CYCLOPE } from '../../../../shared/src/content/monstres/cyclope.ts';
import type { Disc } from '../foes.ts';
import type { Cue } from '../signatures.ts';
import { type Bete, DUST, around, bones, burst, front, gouges, moves, zones } from './gestes.ts';

const m = moves(CYCLOPE, { head: ['head', 0.9], feet: ['foot_L', 'foot_R'] });
// La massue : « fer_1 » part de la poignée, « fer_2 » du milieu jusqu'à la tête, « fer_3 » jusqu'au bout.
const trunk = bones([['fer_2', 0], ['fer_3', 0], ['fer_3', 1]], 0.65);

// Le rayon de l'œil : il descend de l'œil jusqu'au sol à 3,4 unités devant, puis file au ras des dalles. Seul ce qui est au sol brûle.
const [NEAR, REACH, GROW] = [3.4, 12, 20];
const eyeOf = (root: THREE.Object3D): { eye: THREE.Vector3; way: THREE.Vector3 } => {
  const head = root.getObjectByName('head')!;
  const eye = head.localToWorld(new THREE.Vector3(0, 1.25, 0));
  return { eye, way: eye.clone().sub(head.getWorldPosition(new THREE.Vector3())).setY(0).normalize() };
};
const ray = (from: number) => (root: THREE.Object3D, s: number, ms: number): Disc[] => {
  const { eye, way } = eyeOf(root);
  const end = NEAR * s + s * Math.min(REACH - NEAR, (Math.max(0, ms - from) / 1000) * GROW);
  const out: Disc[] = [];
  for (let d = NEAR * s; d <= end;) {
    const r = (0.28 + 0.5 * (d / (REACH * s))) * s;
    out.push({ x: eye.x + way.x * d, y: 0.9, z: eye.z + way.z * d, r });
    d += r * 0.9;
  }
  return out;
};
const [from, to] = m.of('oeil').active[0];
const beam: Cue = { from, to, every: 25, draw: (fx, on) => {
  const { eye, way } = eyeOf(on.root);
  const hit = eye.clone().addScaledVector(way, NEAR * on.size).setY(0.5);
  const run = hit.clone().sub(eye);
  for (let i = 0; i < 6; i++) {
    const at = eye.clone().addScaledVector(run, (i + Math.random()) / 6);
    fx.bit('fire', at, [run.x * 0.6, run.y * 0.6, run.z * 0.6], 0.3 + 0.5 * (i / 6), 130, 0xffffff, 0, 'feu');
  }
} };
/** La foudre qui tombe du ciel sur la massue plantée. */
const bolts: Cue = { from: 1750, to: 2500, every: 90, draw: (fx, on) => {
  const at = on.root.getObjectByName('fer_3')!.getWorldPosition(new THREE.Vector3());
  let p = { x: at.x + 3 * (Math.random() - 0.5), y: 22, z: at.z + 3 * (Math.random() - 0.5) };
  for (let i = 0; i < 7; i++) {
    const q = { x: at.x + 2.4 * (Math.random() - 0.5) * (1 - i / 7), y: 22 - 3.1 * (i + 1), z: at.z + 2.4 * (Math.random() - 0.5) * (1 - i / 7) };
    fx.bit('streak', p, [(q.x - p.x) * 9, (q.y - p.y) * 9, (q.z - p.z) * 9], 0.22, 130, i % 2 ? 0xfff27a : 0xc9e8ff);
    p = q;
  }
} };

export const cyclope: Bete = {
  name: 'le Cyclope',
  blurb: 'Un géant à un seul œil, un bras énorme, un tronc cerclé de fer qui appelle la foudre. Lent, mais rien n’est hors de sa portée.',
  voice: { of: 'geant', rate: 0.85 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1]], 0.75]], factor: 1.4, bare: 1.8 },
    bras: { lines: [[[['hand_R1', 0.4], ['hand_R2', 0], ['hand_R', 0], ['hand_R', 0.6]], 0.65]], bare: 1.25 },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 1.05],
      [[['hand_L1', 0], ['hand_L2', 0], ['hand_L', 0], ['hand_L', 0.4]], 0.35],
      ...['foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0], [n, 0.8]], 0.45]),
    ] },
  }),
  breaks: {
    tête: { layer: 'casque', cry: 'CASQUE FENDU !', falls: true, bone: 'head', sound: 'casse_cornes' },
    bras: { layer: 'bras', cry: 'BRASSARD ARRACHÉ !', falls: true, bone: 'hand_R2', sound: 'casse_cornes' },
  },
  sores: { tête: { name: 'crâne', bones: ['head'] }, bras: { name: 'gros bras', bones: ['hand_R2'] }, corps: { name: 'ventre', bones: ['spine'] } },
  looks: {
    massue: m.slam('massue', 'Massue d’orage', 'Le tronc monte au ciel en crépitant et s’écrase devant lui, puis la foudre tombe. Pas de côté, puis ne reste pas sur les cercles.', {
      discs: trunk, color: 0xfff27a, rocks: 48, flame: 'foudre', cues: [burst([1700], 'foudre'), bolts], sounds: [[1750, 'souffle']],
    }),
    fauche: m.claw('fauche', 'Tronc faucheur', 'Il ramène le tronc très loin à sa droite, puis balaie tout le devant. Roule à travers, ou colle-toi à ses jambes.', {
      blades: [[['fer_2', 0], ['fer_3', 0.8]]], r: 0.7, color: 0xc88a4a, discs: bones([['fer_1', 1], ['fer_2', 0], ['fer_3', 0], ['fer_3', 1]], 0.7),
    }),
    pied: m.claw('pied', 'Coup de pied', 'Il arme la jambe loin en arrière : le pied part tout droit. Écarte-toi de son côté gauche.', {
      blades: [[['foot_R2', 0.5], ['foot_R', 0.8]]], r: 0.7, color: 0xffe2c0, discs: (...at) => [...bones([['foot_R2', 0.6], ['foot_R', 0], ['foot_R', 1]], 0.75)(...at), ...front(2.2, 0.9, -0.8)(...at)],
    }),
    assise: m.stomp('assise', 'Siège du géant', 'Collé à lui ou dans son dos : il se soulève et s’assoit de tout son poids. Éloigne-toi de ses jambes et de son dos.', {
      discs: (...at) => [...around(1.7)(...at), ...front(-1.9, 1.8)(...at)], color: 0x8fb4e8, cues: [gouges([1550], ['foot_L', 'foot_R'])],
    }),
    oeil: m.breath('oeil', 'Regard brûlant', 'La main en visière, il rassemble la lumière dans son œil, puis balaie le sol. Passe sous lui, ou roule à travers le rayon.', {
      flame: 'feu', discs: ray(from), cues: [beam],
    }),
    rage: m.rage('Blessé, il brandit son tronc et hurle : ce cri ne blesse pas, frappe ! Ensuite, il enchaîne.', DUST),
  },
};
