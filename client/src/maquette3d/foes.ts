// Les monstres vus par la page : ce qui touche, animations et sons. Temps, dégâts et comportement : shared/ (bosses.ts, boss.ts).
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { Flame } from './flammes.ts';
import type { Cue } from './signatures.ts';
import { BEHEMOTH, BITES, STOMPS, type BossAttack, type BossSheet, VOUIVRE } from '../../../shared/src/content/bosses.ts';

/** Zone qui touche, en mètres, vue de dessus. */
export interface Disc { x: number; z: number; r: number; y?: number } // y = hauteur du centre (pour ce que l'épée peut atteindre)

/** Dit si une partie du monstre est cassée. */
export type Broken = (part: string) => boolean;

/** Partie du monstre que l'épée peut toucher. */
export interface Part { name: string; factor: number; discs: Disc[] }

/** La part d'une attaque qui dépend du modèle. */
export interface Look {
  name: string;
  tell: string;
  clips: [string] | [string, string]; // deux versions (loin, près) mélangées selon la distance de la cible
  shakes: number[];
  sounds: [number, string, number?][]; // instant (ms), bruitage (« ~cri » : dans la voix du monstre) et vitesse : le signal d'une attaque s'entend toujours au même moment
  discs: (root: THREE.Object3D, scale: number, ms: number, broken: Broken) => Disc[]; // ce qui blesse, lu sur les os
  jet?: boolean; // ses disques sont des flammes
  flame?: Flame; // la couleur de ce qu'il crache (le feu par défaut)
  cues?: Cue[]; // sa signature (celles de la Vouivre et du Béhémoth sont dans signatures.ts)
  heats?: number[]; // instants où le feu lui sort de la gueule : sa gorge s'allume avant
}
export type Attack = BossAttack & Look;

export interface Foe {
  sheet: BossSheet; // sheet.id = préfixe de ses cris dans sons/
  name: string;
  voice?: { of: string; rate: number }; // famille de cris, plus grave ou plus aiguë ; par défaut, la sienne
  model: GLTF;
  attacks: Attack[];
  parts: (root: THREE.Object3D, scale: number, broken: Broken) => Part[];
  breaks: Record<string, Break>;
  sores: Record<string, { name: string; bones: string[] }>; // zones où une plaie peut s'ouvrir, et où elle se voit
}
/** Ce qu'on voit quand une partie casse : le maillage `layer` laisse la place à `layer_casse` (tools/blender/). */
export interface Break {
  layer: string;
  sound?: string; // casse_ailes, casse_cornes ou casse_queue ; par défaut, celui de sa couche
  cry: string; // affiché en grand
  falls: boolean; // les morceaux tombent au sol et y restent
  bone: string; // d'où part l'éclat
}
export const dress = (sheet: BossSheet, looks: Record<string, Look>): Attack[] => sheet.attacks.map((a) => {
  if (!looks[a.id]) throw new Error(`attaque sans animation : ${sheet.id}/${a.id}`);
  return { ...a, ...looks[a.id] };
});

/** Le long d'une suite d'os : des disques qui se chevauchent. Ce qu'on voit est donc ce qui touche. */
export function along(root: THREE.Object3D, points: [string, number][], r: number, scale: number): Disc[] {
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

/** Un jet part du museau et s'allonge vite ; il descend vers le sol en s'élargissant. reach, wide, grow (par seconde) : à l'échelle du modèle ; bone : os de la tête, et longueur du museau. */
export const jet = ({ from, reach = 13.5, grow = 22, wide = 1, bone = ['head', 2.1] as [string, number] }: { from: number; reach?: number; grow?: number; wide?: number; bone?: [string, number] }) => (root: THREE.Object3D, s: number, ms: number): Disc[] => {
  const head = root.getObjectByName(bone[0])!;
  const mouth = head.localToWorld(new THREE.Vector3(0, bone[1], 0));
  const way = mouth.clone().sub(head.getWorldPosition(new THREE.Vector3())).setY(0).normalize();
  const length = s * Math.min(reach, (Math.max(0, ms - from) / 1000) * grow);
  const out: Disc[] = [];
  for (let d = 0; d <= length;) {
    const k = d / (reach * s);
    const r = (0.5 + 0.75 * k) * wide * s;
    out.push({ x: mouth.x + way.x * d, y: 1 + (mouth.y - 1) * Math.max(0, 1 - 2 * k), z: mouth.z + way.z * d, r });
    d += r * 0.9;
  }
  return out;
};
/** Cri de rage : le moment où il hurle. */
export const FURY_MS = 820;
const TAIL_END: [string, number][] = [['tail5', 0], ['tail5', 2.6]];
export const NOTHING = (): Disc[] => []; // ce sont ses projectiles qui blessent

export const vouivre = (model: GLTF): Foe => ({
  sheet: VOUIVRE,
  name: 'la Vouivre',
  model,
  breaks: {
    tête: { layer: 'cornes', cry: 'CORNES BRISÉES !', falls: true, bone: 'head' },
    ailes: { layer: 'ailes', cry: 'AILES DÉCHIRÉES !', falls: false, bone: 'chest' },
    queue: { layer: 'queue', cry: 'QUEUE TRANCHÉE !', falls: true, bone: 'tail4' },
  },
  sores: {
    tête: { name: 'tête', bones: ['head'] },
    ailes: { name: 'ailes', bones: ['hand_L', 'hand_R'] },
    queue: { name: 'queue', bones: ['tail3'] },
    corps: { name: 'corps', bones: ['chest'] },
  },
  parts: (root, s, broken) => [
    { name: 'tête', factor: broken('tête') ? 1.75 : 1.5, discs: along(root, [['head', 0], ['head', 2.1]], 0.6, s) }, // sans ses cornes, le crâne est à nu
    { name: 'queue', factor: 1, discs: along(root, [['tail1', 0], ['tail2', 0], ['tail3', 0], ['tail4', 0], ...(broken('queue') ? [] : TAIL_END)], 0.6, s) },
    { name: 'ailes', factor: 1, discs: ['L', 'R'].flatMap((n) => along(root, [[`forearm_${n}`, 0], [`hand_${n}`, 0], [`finger1b_${n}`, 0]], 0.4, s)) },
    { name: 'corps', factor: 1, discs: [
      ...along(root, [['neck1', 0], ['neck2', 0], ['neck3', 0], ['neck4', 0], ['head', 0]], 0.55, s),
      ...along(root, [['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 1.2, s),
      ...['L', 'R'].flatMap((n) => along(root, [[`thigh_${n}`, 0], [`shin_${n}`, 0], [`meta_${n}`, 0], [`toe_${n}`, 0]], 0.45, s)),
    ] },
  ],
  attacks: dress(VOUIVRE, {
    snap: {
      name: 'Coup de croc',
      tell: 'La tête part de côté, gueule ouverte, et claque aussitôt. Roule dès qu’elle se dresse. Seul, c’est un petit coup ; elle peut enchaîner.',
      clips: ['snap'],
      shakes: [650],
      sounds: [[80, 'gueule'], [560, 'croc', 1.2]],
      discs: (root, s) => along(root, [['head', 0], ['head', 2.5]], 0.85, s),
    },
    cleave: {
      name: 'Cleave de queue',
      tell: 'La queue s’enroule sur un côté, puis fauche d’un seul coup : roule à travers, ou colle-toi à ses pattes. Attention, elle repasse souvent dans l’autre sens.',
      clips: ['cleave'],
      shakes: [],
      sounds: [[0, 'vouivre_grogne'], [130, 'queue_arme'], [900, 'queue', 1.3]],
      // Seul le bout fauche : la base de la queue ne blesse pas, pour qu'on puisse se réfugier contre ses pattes.
      discs: (root, s, _, broken) => (broken('queue') ? along(root, [['tail3', 0.8], ['tail4', 0]], 0.85, s)
        : [...along(root, [['tail4', 0], ...TAIL_END], 0.75, s), ...along(root, [['tail5', 2.4], ['tail5', 3]], 1.5, s)]),
    },
    lash: {
      name: 'Retour de queue',
      tell: 'La queue revient par le même chemin : reste contre ses pattes, ou roule encore une fois à travers. Elle se retrouve face à toi.',
      clips: ['lash'],
      shakes: [],
      sounds: [[40, 'queue_arme', 1.3], [560, 'queue', 1.3]],
      discs: (root, s, _, broken) => (broken('queue') ? along(root, [['tail3', 0.8], ['tail4', 0]], 0.85, s)
        : [...along(root, [['tail4', 0], ...TAIL_END], 0.75, s), ...along(root, [['tail5', 2.4], ['tail5', 3]], 1.5, s)]),
    },
    bite: {
      name: 'Triple morsure',
      tell: 'Le cou se replie, puis la gueule s’ouvre : c’est le signal, roule. La troisième se fait attendre, ne pars pas trop tôt.',
      clips: ['bite', 'bite_near'],
      shakes: BITES,
      sounds: BITES.flatMap((b): [number, string][] => [[b - 400, 'gueule'], [b - 95, 'croc']]),
      discs: (root, s) => along(root, [['head', 0], ['head', 2.5]], 0.85, s),
    },
    gust: {
      name: 'Battement d’ailes',
      tell: 'Tu es trop près : il se cabre, ailes dressées. Quand elles s’abattent, roule vers lui : tu restes au contact et tu punis. Sinon, le souffle te repousse.',
      clips: ['gust'],
      shakes: [950],
      sounds: [[0, 'vouivre_grogne'], [360, 'aile'], [920, 'souffle']],
      // Les ailes, puis un souffle tout autour de lui : on n'y échappe pas en passant derrière.
      discs: (root, s) => [...['L', 'R'].flatMap((n) => along(root, [[`hand_${n}`, 0], [`finger1b_${n}`, 0], [`finger1b_${n}`, 2]], 1.1, s)), { x: root.position.x, z: root.position.z, r: 4.3 * s }],
    },
    pounce: {
      name: 'Bond',
      tell: 'Elle se tasse, croupe haute, queue frémissante : elle va te sauter dessus. Roule sur le côté, ou à travers elle, quand elle décolle.',
      clips: ['pounce'],
      shakes: [1000],
      sounds: [[0, 'vouivre_grogne', 1.2], [700, 'aile', 1.2], [980, 'ecrasement', 1.4]],
      discs: (root, s) => [...along(root, [['chest', 0], ['neck2', 0], ['head', 0], ['head', 2]], 1, s), ...along(root, [['hand_L', 0], ['chest', 0], ['hand_R', 0]], 0.9, s)],
    },
    hop: {
      name: 'Recul',
      tell: 'D’un coup d’ailes, elle saute en arrière. Ce recul ne blesse pas, mais il cache la suite : un bond, une ruée ou le feu.',
      clips: ['hop'],
      shakes: [560],
      sounds: [[140, 'aile', 1.1], [540, 'galop']],
      discs: NOTHING,
    },
    flip: {
      name: 'Volte de queue',
      tell: 'Elle recule de deux pas, tête basse, queue dressée, ailes ouvertes : tout son corps va se retourner. La queue fouette DEVANT elle. Écarte-toi de son axe, ou roule.',
      clips: ['flip'],
      shakes: [980, 1790],
      sounds: [[0, 'vouivre_cri'], [560, 'aile'], [860, 'envol', 1.2], [900, 'queue'], [1790, 'ecrasement', 1.3]],
      // La queue seulement, et seulement tant qu'elle passe à hauteur d'homme.
      discs: (root, s) => [...along(root, [['tail2', 0], ['tail4', 0], ...TAIL_END], 1.1, s), ...along(root, [['tail5', 2.2], ['tail5', 3]], 1.6, s)].filter((d) => d.y! - d.r < 2),
    },
    dive: {
      name: 'Envol et piqué',
      tell: 'Son ombre te suit. Quand les ailes se referment, elle se fige : sors de son axe ou roule. Ses cornes restent plantées, punis-la.',
      clips: ['dive'],
      shakes: [2400],
      sounds: [[0, 'vouivre_cri'], [500, 'envol'], [850, 'aile'], [1200, 'aile'], [1550, 'aile'], [1820, 'pique'], [2400, 'ecrasement']],
      // Un couloir sous le corps, plus le choc là où la tête s'écrase.
      discs: (root, s) => [...along(root, [['chest', 0], ['neck1', 0], ['head', 0]], 1.2, s), ...along(root, [['head', 2], ['head', 2.5]], 2.3, s)],
    },
    charge: {
      name: 'Ruée',
      tell: 'Loin d’elle, elle te charge. Elle crie, se ramasse, puis galope tout droit : roule sur le CÔTÉ au départ. Elle peut faire demi-tour et recommencer.',
      clips: ['charge'],
      shakes: [800, 1120, 1440, 1760],
      sounds: [[0, 'vouivre_cri'], [420, 'queue_arme'], [790, 'galop', 1.2], [1110, 'galop', 1.2], [1430, 'galop', 1.2], [1760, 'souffle']],
      discs: (root, s) => along(root, [['hips', 0], ['chest', 0], ['neck1', 0], ['neck3', 0], ['head', 0], ['head', 2]], 1, s),
    },
    embers: {
      name: 'Crachat de braises',
      tell: 'Sa gorge s’allume, puis il crache : deux boules, et un éventail de cinq. Fais un pas de côté, roule à travers, ou cours sous sa gueule.',
      clips: ['embers'],
      shakes: [],
      sounds: [[0, 'vouivre_grogne'], [750, 'feu_tir'], [1250, 'feu_tir'], [1950, 'feu_tir'], [1990, 'feu_tir']],
      heats: [750, 1250, 1950],
      discs: NOTHING,
    },
    breath: {
      name: 'Souffle de feu',
      tell: 'Il inspire, tête sur sa gauche, puis balaie devant lui. Roule à travers le jet, ou passe sous son cou. Après, il souffle, tête basse : vise-la.',
      clips: ['breath'],
      shakes: [],
      sounds: [[60, 'inspire', 1.2], [1020, 'flammes', 1.2]],
      heats: [1050],
      jet: true,
      discs: jet({ from: 1050, grow: 34 }),
    },
    rain: {
      name: 'Pluie de braises',
      tell: 'Il crache vers le ciel et le feu retombe là où tu étais : ne t’arrête jamais, évite les ombres. Son corps est sans défense.',
      clips: ['rain'],
      shakes: [],
      sounds: [[0, 'vouivre_cri'], ...[900, 1250, 1600, 1950, 2300].map((t): [number, string] => [t, 'feu_tir'])],
      heats: [900, 1250, 1600, 1950, 2300],
      discs: NOTHING,
    },
    fury: {
      name: 'Cri de rage',
      tell: 'Blessée, elle se dresse et hurle : ce cri ne blesse pas, frappe ! Ensuite elle souffle moins et enchaîne jusqu’à quatre coups ; après le premier cri, elle ose la Volte de queue.',
      clips: ['fury'],
      shakes: [FURY_MS],
      sounds: [[0, 'vouivre_grogne'], [FURY_MS - 60, 'vouivre_rage']],
      discs: NOTHING,
    },
  }),
});

export const behemoth = (model: GLTF): Foe => ({
  sheet: BEHEMOTH,
  name: 'le Béhémoth',
  model,
  breaks: {},
  sores: {},
  parts: (root, s) => [
    { name: 'tête', factor: 1.5, discs: along(root, [['neck', 0], ['head', 0], ['head', 1]], 0.55, s) },
    { name: 'corps', factor: 1, discs: [
      ...along(root, [['hips', 0], ['spine', 0], ['chest', 0], ['neck', 0]], 1.3, s),
      ...along(root, [['tail1', 0], ['tail2', 0], ['tail3', 0], ['tail3', 1.4]], 0.45, s),
      ...['L', 'R'].flatMap((n) => [...along(root, [[`forearm_${n}`, 0], [`hand_${n}`, 0], [`hand_${n}`, 0.7]], 0.6, s),
        ...along(root, [[`thigh_${n}`, 0], [`shin_${n}`, 0], [`foot_${n}`, 0]], 0.45, s)]),
    ] },
  ],
  attacks: dress(BEHEMOTH, {
    slam: {
      name: 'Écrasement des deux poings',
      tell: 'Il se ramasse, se dresse, marque un temps, puis frappe : sors de devant lui, ou roule au dernier moment.',
      clips: ['slam'],
      shakes: [1350],
      sounds: [[230, 'behemoth_arme'], [1350, 'poings']],
      discs: (root, s) => {
        const p = root.localToWorld(new THREE.Vector3(0, 0, 2.9)); // là où tombent les poings, plus l'onde de choc
        return [{ x: p.x, z: p.z, r: 2.3 * s }];
      },
    },
    tail: {
      name: 'Fauchage de queue',
      tell: 'Tu es derrière lui : sa queue s’enroule sur un côté, puis fauche tout l’arrière. Roule à travers quand elle arrive, ou colle-toi à ses pattes.',
      clips: ['tail'],
      shakes: [],
      sounds: [[0, 'behemoth_grogne'], [300, 'queue_arme'], [1030, 'queue']],
      discs: (root, s) => [...along(root, [['tail2', 0.3], ['tail3', 0], ['tail3', 1]], 0.6, s), ...along(root, [['tail3', 1.2], ['tail3', 1.6]], 1, s)],
    },
    stomp: {
      name: 'Piétinement',
      tell: 'Tu es sous lui : un poing, puis l’autre, puis il se soulève et retombe de tout son poids. La dernière touche tout autour : garde ta roulade pour elle.',
      clips: ['stomp'],
      shakes: STOMPS,
      sounds: [[0, 'behemoth_grogne'], [900, 'ecrasement'], [1450, 'ecrasement'], [1650, 'behemoth_arme'], [2450, 'poings']],
      discs: (root, s, ms) => {
        if (ms > (STOMPS[1] + STOMPS[2]) / 2) return [{ x: root.position.x, z: root.position.z, r: 3.1 * s }];
        const fist = root.getObjectByName(ms < (STOMPS[0] + STOMPS[1]) / 2 ? 'hand_L' : 'hand_R')!.getWorldPosition(new THREE.Vector3());
        return [{ x: fist.x, z: fist.z, r: 1.6 * s }];
      },
    },
    charge: {
      name: 'Charge',
      tell: 'Tu es loin : il gratte le sol, cornes basses, puis il fonce. Il est trop large pour fuir sur le côté : roule VERS lui au dernier moment, tu passes sous son ventre.',
      clips: ['charge'],
      shakes: [1100, 1450, 1800, 2150, 2500],
      sounds: [[0, 'behemoth_cri'], [1080, 'galop'], [1430, 'galop'], [1780, 'galop'], [2130, 'galop'], [2520, 'souffle']],
      discs: (root, s) => [-2.3, -1.15, 0, 1.15, 2.3].map((x) => { const p = root.localToWorld(new THREE.Vector3(x, 0, 2.4)); return { x: p.x, z: p.z, r: 0.6 * s }; }), // le front : poings, tête et cornes
    },
  }),
});
