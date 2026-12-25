// Les monstres de la maquette : leurs attaques, leurs temps (ms, écrits dans tools/blender/*.py) et ce qui touche.
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

/** Zone qui touche, en mètres, vue de dessus. */
export interface Disc { x: number; z: number; r: number; y?: number } // y = hauteur du centre (pour ce que l'épée peut atteindre)

/** Partie du monstre que l'épée peut toucher. */
export interface Part { name: string; factor: number; discs: Disc[] }

export interface Attack {
  id: string;
  name: string;
  tell: string;
  clips: [string] | [string, string]; // deux versions (loin, près) mélangées selon la distance de la cible
  total: number;
  damage: number;
  active: [number, number][]; // chaque passage ne touche qu'une fois
  aims: (ms: number) => boolean; // suit-il encore sa cible ?
  shakes: number[];
  sounds: [number, string][]; // instant (ms) et bruitage : le signal d'une attaque s'entend toujours au même moment
  range: (distance: number, angle: number) => boolean; // quand il la choisit ; angle = écart à son axe, en radians
  discs: (root: THREE.Object3D, scale: number) => Disc[];
  /** Qui est touché est repoussé d'autant de mètres. */
  push?: number;
  /** En l'air de `from` à `to` : il survole sa cible jusqu'à `lock`, à `speed` m/s ; `ahead` = où il tombe devant lui (modèle). */
  flight?: { from: number; lock: number; to: number; speed: number; ahead: number };
}

export interface Foe {
  id: string; // préfixe de ses cris dans sons/
  name: string;
  model: GLTF;
  walkSpeed: number; // m/s de l'animation de marche à vitesse normale, à l'échelle 1
  stopAt: number; // il avance jusqu'à cette distance (m)
  attacks: Attack[];
  hp: number;
  parts: (root: THREE.Object3D, scale: number) => Part[];
}

/** Le long d'une suite d'os : des disques qui se chevauchent. Ce qu'on voit est donc ce qui touche. */
function along(root: THREE.Object3D, points: [string, number][], r: number, scale: number): Disc[] {
  const at = points.map(([name, y]) => {
    const bone = root.getObjectByName(name);
    if (!bone) throw new Error(`os absent : ${name}`);
    return bone.localToWorld(new THREE.Vector3(0, y, 0)); // l'axe Y d'un os va vers son bout
  });
  const out: Disc[] = [];
  for (let i = 1; i < at.length; i++) {
    for (let k = i === 1 ? 0 : 1; k <= 4; k++) {
      const p = at[i - 1].clone().lerp(at[i], k / 4);
      out.push({ x: p.x, y: p.y, z: p.z, r: r * scale });
    }
  }
  return out;
}

const BITES = [800, 1600, 2850];

export const vouivre = (model: GLTF): Foe => ({
  id: 'vouivre',
  name: 'la Vouivre',
  model,
  walkSpeed: 2.53,
  stopAt: 11,
  hp: 5500,
  parts: (root, s) => [
    { name: 'tête', factor: 1.5, discs: along(root, [['head', 0], ['head', 2.1]], 0.6, s) },
    { name: 'corps', factor: 1, discs: [
      ...along(root, [['neck1', 0], ['neck2', 0], ['neck3', 0], ['neck4', 0], ['head', 0]], 0.55, s),
      ...along(root, [['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 1.2, s),
      ...along(root, [['tail1', 0], ['tail2', 0], ['tail3', 0], ['tail4', 0], ['tail5', 0], ['tail5', 2.6]], 0.6, s),
      ...['L', 'R'].flatMap((n) => [...along(root, [[`thigh_${n}`, 0], [`shin_${n}`, 0], [`meta_${n}`, 0], [`toe_${n}`, 0]], 0.45, s),
        ...along(root, [[`forearm_${n}`, 0], [`hand_${n}`, 0], [`finger1b_${n}`, 0]], 0.4, s)]),
    ] },
  ],
  attacks: [
    {
      id: 'cleave',
      name: 'Cleave de queue',
      tell: 'La queue s’enroule sur un côté, puis il pivote : roule à travers quand elle arrive, ou colle-toi à ses pattes. Il finit de dos.',
      clips: ['cleave'],
      total: 3400,
      damage: 35,
      active: [[1050, 1850]],
      aims: (ms) => ms < 900,
      shakes: [],
      sounds: [[0, 'vouivre_grogne'], [150, 'queue_arme'], [820, 'queue']],
      // Collé à ses pattes, le cleave passe au-dessus : il le tente encore parfois, c'est une ouverture pour le joueur.
      range: (d, a) => (d > 4.5 || Math.random() < 0.4) && d < 14 && (d < 8.5 || a > 0.7 || Math.random() < 0.7),
      // Seul le bout fauche : la base de la queue ne blesse pas, pour qu'on puisse se réfugier contre ses pattes.
      discs: (root, s) => [...along(root, [['tail4', 0], ['tail5', 0], ['tail5', 2.6]], 0.75, s), ...along(root, [['tail5', 2.4], ['tail5', 3]], 1.5, s)],
    },
    {
      id: 'bite',
      name: 'Triple morsure',
      tell: 'Le cou se replie, puis la gueule s’ouvre : c’est le signal, roule. La troisième se fait attendre, ne pars pas trop tôt.',
      clips: ['bite', 'bite_near'],
      total: 4300,
      damage: 25,
      active: BITES.map((b) => [b - 50, b + 40]),
      aims: (ms) => ms < 2850 && !BITES.some((b) => ms > b - 450 && ms < b + 180), // la gueule s'ouvre = il ne vise plus
      shakes: BITES,
      sounds: BITES.flatMap((b): [number, string][] => [[b - 400, 'gueule'], [b - 95, 'croc']]),
      range: (d, a) => d >= 6 && d < 13.5 && a < 0.6,
      discs: (root, s) => along(root, [['head', 0], ['head', 2.5]], 0.85, s),
    },
    {
      id: 'gust',
      name: 'Battement d’ailes',
      tell: 'Tu es trop près : il se cabre, ailes dressées. Quand elles s’abattent, roule vers lui : tu restes au contact et tu punis. Sinon, le souffle te repousse.',
      clips: ['gust'],
      total: 3000,
      damage: 15,
      active: [[1190, 1240]],
      aims: (ms) => ms < 700,
      shakes: [1200],
      sounds: [[0, 'vouivre_grogne'], [450, 'aile'], [1170, 'souffle']],
      range: (d) => d < 5.5,
      // Les ailes, puis un souffle tout autour de lui : on n'y échappe pas en passant derrière.
      discs: (root, s) => [...['L', 'R'].flatMap((n) => along(root, [[`hand_${n}`, 0], [`finger1b_${n}`, 0], [`finger1b_${n}`, 2]], 1.1, s)), { x: root.position.x, z: root.position.z, r: 4.3 * s }],
      push: 7,
    },
    {
      id: 'dive',
      name: 'Envol et piqué',
      tell: 'Son ombre te suit. Quand les ailes se referment, elle se fige : sors de son axe ou roule. Ses cornes restent plantées, punis-la.',
      clips: ['dive'],
      total: 6000,
      damage: 40,
      active: [[3600, 3700]],
      aims: (ms) => ms < 3000,
      shakes: [3650],
      sounds: [[0, 'vouivre_cri'], [700, 'envol'], [1250, 'aile'], [1700, 'aile'], [2150, 'aile'], [2600, 'aile'], [2880, 'pique'], [3650, 'ecrasement']],
      range: (d) => (d > 13.5 && d < 38) || (d < 5.5 && Math.random() < 0.4), // de loin ; parfois aussi pour se dégager d'un joueur collé
      // Un couloir sous le corps, plus le choc là où la tête s'écrase.
      discs: (root, s) => [...along(root, [['chest', 0], ['neck1', 0], ['head', 0]], 1.2, s), ...along(root, [['head', 2], ['head', 2.5]], 2.3, s)],
      flight: { from: 700, lock: 3000, to: 3650, speed: 16, ahead: 5.28 },
    },
  ],
});

export const behemoth = (model: GLTF): Foe => ({
  id: 'behemoth',
  name: 'le Béhémoth',
  model,
  walkSpeed: 1.58,
  stopAt: 5.5,
  hp: 3700,
  parts: (root, s) => [
    { name: 'tête', factor: 1.5, discs: along(root, [['neck', 0], ['head', 0], ['head', 1]], 0.55, s) },
    { name: 'corps', factor: 1, discs: [
      ...along(root, [['hips', 0], ['spine', 0], ['chest', 0], ['neck', 0]], 1.3, s),
      ...along(root, [['tail1', 0], ['tail2', 0], ['tail3', 0], ['tail3', 1.4]], 0.45, s),
      ...['L', 'R'].flatMap((n) => [...along(root, [[`forearm_${n}`, 0], [`hand_${n}`, 0], [`hand_${n}`, 0.7]], 0.6, s),
        ...along(root, [[`thigh_${n}`, 0], [`shin_${n}`, 0], [`foot_${n}`, 0]], 0.45, s)]),
    ] },
  ],
  attacks: [
    {
      id: 'slam',
      name: 'Écrasement des deux poings',
      tell: 'Il se ramasse, se dresse, marque un temps, puis frappe : sors de devant lui, ou roule au dernier moment.',
      clips: ['slam'],
      total: 3000,
      damage: 35,
      active: [[1350, 1370]],
      aims: (ms) => ms < 900,
      shakes: [1350],
      sounds: [[230, 'behemoth_arme'], [1350, 'poings']],
      range: (d) => d < 8.3,
      discs: (root, s) => {
        const p = root.localToWorld(new THREE.Vector3(0, 0, 2.9)); // là où tombent les poings, plus l'onde de choc
        return [{ x: p.x, z: p.z, r: 2.3 * s }];
      },
    },
  ],
});
