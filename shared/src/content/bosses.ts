// Fiches des monstres : temps des attaques (ms, les mêmes que dans tools/blender/*.py), dégâts, conditions.
// Ce qui dépend du modèle 3D (zones de touche, animations, sons) est dans client/src/maquette3d/foes.ts.

import type { WoundRules } from '../wound.ts';
import type { Ailment, Element, Stars } from './elements.ts';

import { BOSS_SIZE, MOOD } from './monstres/base.ts';
import { MONSTRES } from './monstres/index.ts';

export { BOSS_SIZE };

export interface BossAttack {
  id: string;
  total: number; // repos compris
  /** Il se remet de son coup : l'animation s'arrête à l'instant `at` pendant `ms`, en respirant sur ses `sway` dernières ms. */
  rest?: { at: number; ms: number; sway: number };
  /** Le coup le retourne : son corps pivote de `by` radians de `from` à `to`, autour d'un point à `behind` derrière son centre (modèle). */
  spin?: { from: number; to: number; by: number; behind: number };
  damage: number;
  active: [number, number][]; // chaque passage ne touche qu'une fois
  aims: (ms: number) => boolean; // suit-il encore sa cible ?
  /** Quand il la choisit ; angle = écart à son axe, en radians ; random = tirage entre 0 et 1. */
  range: (distance: number, angle: number, random: () => number) => boolean;
  /** Une fois cette partie cassée, il ne la tente plus que d'aussi près (m) ; 0 = plus jamais. */
  broken?: { part: string; within: number };
  /** Rase le sol : un chasseur en l'air (Envol) passe au-dessus. */
  low?: boolean;
  steady?: boolean; // on ne repousse pas un jet de flammes : la garde parfaite protège, mais il continue
  /** Gros coup : qui le prend est projeté d'autant de mètres et mis à terre. Les autres le font seulement broncher. */
  fells?: number;
  /** Qui se protège est repoussé d'une part de ces mètres (un tiers derrière un écu). */
  push?: number;
  /** Attaque à distance : `muzzle` = distance de la gueule devant lui (modèle). */
  shoots?: { muzzle: number; volleys: Volley[] };
  /** Il fonce droit devant de `from` à `to`, puis dérape `skid` ms. Vitesse réglée pour finir `past` m après sa cible, entre `min` et `max` m/s. */
  rush?: { from: number; to: number; skid: number; past: number; min: number; max: number };
  /** Il peut recommencer aussitôt, `max` fois de suite, si sa cible est encore à plus de `beyond` m. */
  again?: { max: number; beyond: number; chance: number };
  /** Fréquence par rapport aux autres attaques possibles au même moment (1 par défaut). */
  weight?: number;
  /** En l'air de `from` à `to` : il survole sa cible jusqu'à `lock`, à `speed` m/s ; `ahead` = où il tombe devant lui (modèle). */
  flight?: { from: number; lock: number; to: number; speed: number; ahead: number };
}
/** Ce qui part de sa gueule à l'instant `at`. */
export interface Volley {
  at: number;
  kind: 'ball' | 'drop'; // boule qui file droit, ou braise qui retombe
  fan?: number; // ball : combien, en éventail (1 par défaut)
  extra?: number; // drop : une sur chaque joueur, plus celles-ci au hasard autour d'eux
}
/** Partie cassable. */
export interface BossPart {
  id: string; // la zone à frapper
  name: string;
  share: number; // dégâts à lui infliger, en part de ses points de vie de départ
  gives: Record<string, number>; // matériaux gagnés en la cassant (materials.ts)
}
/** Allure de bête : la tête regarde d'abord, puis le corps tourne d'une patte à l'autre, et il marche droit devant lui, en courbe. Angles en radians. */
export interface Gait {
  jerk: [number, number]; // angle d'un à-coup, tiré entre les deux
  jerkMs: number;
  pause: [number, number]; // arrêt après chaque à-coup (ms)
  lookMs: number; // la tête se tourne avant les pattes
  slack: number; // en dessous de cet écart, il ne bouge que la tête
  arc: number; // rad/s en marchant
  aim: number; // correction possible pendant qu'il arme son coup
}
/** Blessé, il enrage un moment, puis il est épuisé : le combat respire. Ses coups gardent leurs temps de préparation : ce sont ses pauses qui changent. */
export interface Rage {
  below: number[]; // il enrage en passant sous chacune de ces parts de ses points de vie
  ms: number; // durée d'une rage
  tired: { ms: number; pauseMs: number; haste: number }; // ensuite, épuisé : de longues pauses, des gestes lents
  cry: string; // l'attaque sans danger qui l'annonce
  calm: number; // part qu'il garde de ses repos après un coup
  pauseMs: number; // pause entre deux attaques
  haste: number; // durée de ses à-coups et de ses arrêts, en part de l'allure calme
  chains: Record<string, { to: string; chance: number }>; // après ce coup, l'autre part aussitôt
}
export interface BossSheet {
  id: string;
  rank: number; // de 1 à 4 : le niveau de compte qui l'ouvre est dans rank.ts ; ses armes sont du niveau rank + 1
  rage?: Rage;
  wound?: WoundRules; // absent : on ne peut pas lui ouvrir de plaie
  gait?: Gait; // absent : il pivote d'un bloc, à la vitesse `turn`
  hp: number; // pour un joueur seul, voir HP_SCALE
  girth?: number; // rayon du corps qui repousse le chasseur, dans l'unité du modèle (1,7 par défaut)
  size: number; // agrandissement du modèle ; les distances de la fiche sont en mètres, pour cette taille
  pace: number; // cadence de ses pas (1 = celle de l'animation) : un colosse marche lentement
  turn: number; // rad/s : à quelle vitesse il se retourne
  walkSpeed: number; // m/s de l'animation de marche à vitesse normale, à l'échelle 1
  stopAt: number; // il avance jusqu'à cette distance (m)
  parry: { ms: number; push: number }; // une garde parfaite coupe son attaque : il chancelle au moins ce temps-là et recule d'autant (m)
  weak: Record<Element, Stars>; // ce que valent les éléments contre lui
  frail: Record<Ailment, Stars>; // sa sensibilité aux altérations
  parts: BossPart[];
  trophy: Record<string, number>; // matériaux gagnés en le terrassant
  attacks: BossAttack[];
}

/** Points de vie selon le nombre de joueurs : un peu moins que proportionnel, à plusieurs on se gêne et on se relève. */
export const HP_SCALE = [1, 1.7, 2.4, 3];
/** Durée des combats : multiplie les points de vie de TOUS les monstres. À 1, le robot de tools/duel.mjs gagne en 2 min 15 avec l'équipement du
    rang d'avant ; on suppose qu'un joueur met 2,5 fois plus, soit 5 à 6 min. À corriger avec les durées réelles du bilan. */
export const LENGTH = 1;

export const BITES = [800, 1600, 2850];

export const VOUIVRE: BossSheet = {
  id: 'vouivre',
  rank: 2,
  hp: 7400,
  size: BOSS_SIZE, // 27 m : l'un des plus petits
  pace: 1,
  turn: 1.6,
  walkSpeed: 2.53,
  stopAt: 11,
  parry: { ms: 1500, push: 1 },
  weak: { feu: 0, eau: 2, foudre: 2, glace: 1, dragon: 3 },
  frail: { poison: 1, paralysie: 2, sommeil: 2, explosion: 2 },
  gait: { jerk: [0.52, 0.79], jerkMs: 520, pause: [60, 340], lookMs: 260, slack: 0.42, arc: 0.65, aim: 0.7 },
  rage: {
    ...MOOD, cry: 'fury',
    chains: {
      cleave: { to: 'cleave', chance: 0.45 }, // la queue repasse, et il se retrouve de face
      charge: { to: 'cleave', chance: 0.5 }, // il t'a dépassé : la queue balaie derrière lui
      gust: { to: 'breath', chance: 0.6 }, // le vent te pousse là où le feu arrive
    },
  },
  wound: { share: 0.07, tough: { tête: 1.5, corps: 1.5 }, growth: 0.35, holdMs: 8000, fadeMs: 20_000, openMs: 30_000, factor: 1.3, solid: 0.06, burst: 6, tear: 0.35, reelMs: 1600 },
  parts: [
    { id: 'tête', name: 'Cornes', share: 0.2, gives: { corne: 2 } },
    { id: 'ailes', name: 'Ailes', share: 0.1, gives: { membrane: 2 } },
    { id: 'queue', name: 'Queue', share: 0.1, gives: { aiguillon: 1 } },
  ],
  trophy: { ecaille: 3 },
  attacks: [
    {
      id: 'cleave', low: true, fells: 7, total: 4400, rest: { at: 2350, ms: 1500, sway: 350 }, spin: { from: 1000, to: 1800, by: Math.PI, behind: 1.2 }, damage: 35, active: [[1050, 1850]], aims: (ms) => ms < 900,
      // Collé à ses pattes, le cleave passe au-dessus : il le tente encore parfois, c'est une ouverture pour le joueur.
      range: (d, a, random) => (d > 4.5 || random() < 0.4) && d < 14 && (d < 8.5 || a > 0.7 || random() < 0.7),
      broken: { part: 'queue', within: 9.5 }, // tranchée, elle ne porte plus loin
    },
    {
      id: 'bite', fells: 5, total: 5100, rest: { at: 3650, ms: 800, sway: 500 }, damage: 25, active: BITES.map((b) => [b - 50, b + 40]),
      aims: (ms) => ms < 2850 && !BITES.some((b) => ms > b - 450 && ms < b + 180), // la gueule s'ouvre = il ne vise plus
      range: (d, a) => d >= 6 && d < 13.5 && a < 0.6,
    },
    { id: 'gust', low: true, fells: 8, total: 3500, rest: { at: 2050, ms: 500, sway: 250 }, damage: 15, active: [[1190, 1240]], aims: (ms) => ms < 700, range: (d, _, random) => d < 5.5 && random() < 0.75, push: 7 },
    {
      id: 'dive', fells: 6, total: 7500, rest: { at: 5000, ms: 1500, sway: 900 }, damage: 40, active: [[3600, 3700]], aims: (ms) => ms < 3000,
      range: (d, _, random) => (d > 13.5 && d < 38) || (d < 5.5 && random() < 0.4), // de loin ; parfois aussi pour se dégager d'un joueur collé
      broken: { part: 'ailes', within: 0 }, // déchirées, elles ne le portent plus
      flight: { from: 700, lock: 3000, to: 3650, speed: 16, ahead: 5.28 },
    },
    { // va chercher qui reste loin ; elle ne vise plus 350 ms avant de partir
      id: 'charge', fells: 7, total: 5000, rest: { at: 3450, ms: 1200, sway: 520 }, damage: 30, active: [[1000, 2450]], aims: (ms) => ms < 650, range: (d, a) => d > 13 && d < 42 && a < 0.7,
      rush: { from: 1000, to: 2200, skid: 450, past: 6, min: 17, max: 30 }, again: { max: 2, beyond: 9, chance: 0.6 }, weight: 2.5, push: 3,
    },
    // À plusieurs, chaque boule vise un joueur différent. Sous sa gueule, elles passent au-dessus : s'approcher est la réponse.
    {
      id: 'embers', total: 4200, rest: { at: 2900, ms: 500, sway: 250 }, damage: 20, active: [], aims: (ms) => ms < 2150, range: (d, a) => d > 12.5 && d < 65 && a < 0.7,
      shoots: { muzzle: 8.05, volleys: [{ at: 950, kind: 'ball' }, { at: 1550, kind: 'ball' }, { at: 2250, kind: 'ball', fan: 5 }] },
    },
    { id: 'breath', steady: true, fells: 4, total: 5400, rest: { at: 3600, ms: 1000, sway: 500 }, damage: 30, active: [[1300, 2700]], aims: (ms) => ms < 850, range: (d, a) => d > 8 && d < 26 && a < 0.5 },
    { // même contre un joueur collé : il doit frapper en bougeant
      id: 'rain', total: 5200, rest: { at: 4050, ms: 500, sway: 250 }, damage: 20, active: [], aims: (ms) => ms < 700, range: (d, _, random) => random() < (d > 6 ? 0.5 : 0.35),
      shoots: { muzzle: 1.9, volleys: [1000, 1450, 1900, 2350, 2800].map((at) => ({ at, kind: 'drop', extra: 2 })) },
    },
    { id: 'fury', total: 2600, damage: 0, active: [], aims: (ms) => ms < 500, range: () => false }, // cri de rage : ne blesse pas, voir `rage`
  ],
};

/** Piétinement : poing gauche, poing droit, puis tout le corps. */
export const STOMPS = [900, 1450, 2450];

export const BEHEMOTH: BossSheet = {
  id: 'behemoth',
  rank: 1,
  hp: 3700,
  size: 3 * BOSS_SIZE, // 39 m de long, 18 m de haut
  pace: 0.7,
  turn: 0.8,
  walkSpeed: 1.58,
  stopAt: 16.5,
  parry: { ms: 1300, push: 0.8 },
  weak: { feu: 1, eau: 1, foudre: 2, glace: 3, dragon: 1 },
  frail: { poison: 2, paralysie: 1, sommeil: 1, explosion: 3 },
  parts: [],
  trophy: { cuir: 3 },
  attacks: [ // chaque place autour de lui a sa réponse : devant, derrière, dessous, loin
    { id: 'slam', low: true, fells: 7, total: 3000, damage: 35, active: [[1350, 1370]], aims: (ms) => ms < 900, range: (d, a) => d < 21 && a < 1 },
    { id: 'tail', low: true, fells: 9, total: 3400, damage: 30, active: [[1060, 1560]], aims: () => false, range: (d, a) => d < 26 && a > 1.5, push: 5, weight: 1.5 },
    { id: 'stomp', low: true, fells: 5, total: 3600, damage: 22, active: STOMPS.map((t) => [t, t + 30]), aims: () => false, range: (d) => d < 12.5, push: 4, weight: 0.7 },
    { // seul l'avant blesse : on peut rouler entre ses poings et se retrouver sous son ventre
      id: 'charge', fells: 9, total: 3900, damage: 35, active: [[1100, 2900]], aims: (ms) => ms < 750, range: (d, a) => d > 36 && d < 60 && a < 0.6, // au-delà du point d'arrivée (safeDistance, 33 m)
      rush: { from: 1100, to: 2500, skid: 600, past: 10, min: 16, max: 32 }, push: 5,
    },
  ],
};

export const BOSSES: Record<string, BossSheet> = { vouivre: VOUIVRE, behemoth: BEHEMOTH, ...Object.fromEntries(MONSTRES.map(({ sheet }) => [sheet.id, sheet])) };
