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
  /** Si sa ruée finit dans le mur, il s'y assomme : cette attaque-là, sans danger, prend la suite. C'est au chasseur de l'y attirer. */
  crash?: string;
  /** Il peut recommencer aussitôt, `max` fois de suite, si sa cible est encore à plus de `beyond` m. */
  again?: { max: number; beyond: number; chance: number; angry?: boolean; part?: string }; // angry : en rage seulement ; part : plus jamais une fois cette partie cassée
  /** Fréquence par rapport aux autres attaques possibles au même moment (1 par défaut). */
  weight?: number;
  /** S'il enchaîne sur un autre coup, il coupe son geste à cet instant, sans se remettre. */
  flow?: number;
  /** Il bondit de `by` mètres devant lui (négatif : en arrière) entre `from` et `to`. `aside` : de côté, une fois à gauche, une fois à droite. */
  leap?: { from: number; to: number; by: number; aside?: boolean };
  /** De petits bonds vers sa cible, un par période : il se pose à `reach` m d'elle (de centre à centre), sans dépasser `max` m/s. */
  /** `reach` négatif et `through` : il traverse sa cible et la dépasse d'autant. `turn` : entre deux bonds il se retourne à cette vitesse (rad/s), aussi loin qu'il faut. */
  hops?: { spans: [number, number][]; reach: number; max: number; through?: boolean; turn?: number };
  /** Il rôde de `from` à `to` : il tourne autour de sa cible à `speed` m/s, entre ces deux distances (m), une fois par la gauche, une fois par la droite. */
  prowl?: { from: number; to: number; keep: [number, number]; speed: number };
  /** Si aucun chasseur n'a été touché par le dernier coup à l'instant `at`, cette attaque-là, sans danger, prend la suite. */
  plants?: { at: number; to: string };
  /** Qui prend ce coup est ramené à cette distance (m) de son centre, au lieu d'être repoussé. Il sait qu'il l'a eu : voir `Link.caught`. Une garde l'empêche. */
  grabs?: number;
  /** Il enfle de `from` à `to` : lui infliger cette part de ses points de vie de départ le crève, et l'attaque `into`, sans danger, prend la suite. `weak` : une fois cette partie cassée, la moitié suffit. */
  swell?: { from: number; to: number; share: number; into: string; weak?: string };
  /** Ses braises (`drop`) laissent une nappe là où elles tombent. */
  spill?: boolean;
  /** Une fois cette partie cassée, cette attaque ne laisse plus ni nappe ni éclair. */
  dry?: string;
  /** Les nappes qu'il laisse au sol (shots.ts) : à quel instant, à quelle distance (m), de quel côté (radians, > 0 = à sa gauche). */
  pools?: { at: number; d: number; a: number }[];
  /** Les éclairs en retard (shots.ts) : où il marque le sol, comme `pools`. */
  bolts?: { at: number; d: number; a: number }[];
  /** Son regard part à l'instant `at` : qui le regarde à moins de `reach` m, sans bloc entre eux, est à moitié pétrifié. Une fois cette partie cassée, il ne porte plus qu'à `within` m. */
  gaze?: { at: number; reach: number; broken?: { part: string; within: number } };
  /** Si sa ruée rencontre un bloc de pierre, le bloc éclate et cette attaque-là, sans danger, prend la suite. */
  smash?: string;
  /** Une fois cette partie cassée, ses dégâts sont multipliés par `by`. */
  softer?: { part: string; by: number };
  /** Il ne la tente qu'à partir de ce nombre de rages : le combat change d'acte. */
  after?: number;
  /** En l'air de `from` à `to` : il survole sa cible jusqu'à `lock`, à `speed` m/s ; `ahead` = où il tombe devant lui (modèle). */
  flight?: { from: number; lock: number; to: number; speed: number; ahead: number };
}
/** Ce qui part de sa gueule à l'instant `at`. */
export interface Volley {
  at: number;
  kind: 'ball' | 'drop'; // boule qui file droit, ou braise qui retombe
  blocks?: 'middle' | 'side'; // ball : celle-ci laisse un bloc de pierre là où elle finit (`side` : à gauche ou à droite de l'éventail, tour à tour)
  whole?: string; // pas lancée une fois cette partie cassée
  fan?: number; // ball : combien, en éventail (1 par défaut)
  spread?: number; // angle entre deux boules de l'éventail (rad, 0,2 par défaut)
  straight?: boolean; // ball : droit devant sa gueule, là où il visait, et non sur sa cible à l'instant du tir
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
/** Un coup qui peut en suivre un autre : si sa cible est à cette distance `d` (m) et à cet angle `a` (0 = devant, π = derrière). */
export interface Link { to: string; chance: number; angry?: number; d: [number, number]; a?: [number, number]; caught?: boolean } // angry : chances en rage ; caught : seulement s'il vient d'attraper quelqu'un (`grabs`)
export interface BossSheet {
  id: string;
  rank: number; // de 1 à 4 : le niveau de compte qui l'ouvre est dans rank.ts ; ses armes sont du niveau rank + 1
  /** Mis de côté : on ne peut plus le chasser. Sa fiche reste, pour les outils et pour les objets qu'on a déjà ; un autre monstre donne ses matériaux (`keeps`). */
  retired?: boolean;
  keeps?: string; // ce monstre donne aussi la gemme de celui-là, mis de côté
  rage?: Rage;
  wound?: WoundRules; // absent : on ne peut pas lui ouvrir de plaie
  /** Ses suites de coups, même calme : `max` coups d'affilée au plus, [calme, en rage]. Le dernier laisse toujours son ouverture. Remplace `rage.chains`. */
  combos?: { max: [number, number]; after: Record<string, Link[]> };
  /** Il voit qu'on boit : libre de ses gestes, il se jette sur qui boit à plus de `beyond` m avec cette attaque. Un seul tirage par potion ; l'annonce de l'attaque reste entière. */
  greed?: { attack: string; beyond: number; chance: number };
  pauseMs?: number; // pause entre deux attaques (1200 par défaut)
  run?: number; // m/s : au plus vite, pour rejoindre une cible lointaine (6,5 par défaut)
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
/** Durée des combats : multiplie les points de vie de TOUS les monstres. À 1, le robot de tools/duel.mjs gagnait en 2 min 10 et un joueur battait
    la Vouivre seul en moins de 3 min avec l'arme de départ : trop court. À 2, le robot met 4 min 25 en moyenne. */
export const LENGTH = 2;

/** Triple morsure : deux coups secs, puis un troisième qui se fait attendre. */
export const BITES = [750, 1250, 2200];

const BACK = Math.PI;
/** Règle de la Vouivre : une annonce qu'on a le temps de lire (0,5 à 1 s), une frappe foudroyante (0,1 à 0,35 s), et l'ouverture au bout de la suite.
    Les temps des clips viennent de tools/blender/vouivre.py : changer l'un oblige à changer l'autre. */
export const VOUIVRE: BossSheet = {
  id: 'vouivre',
  rank: 2,
  hp: 7400,
  size: BOSS_SIZE, // 27 m : l'un des plus petits
  pace: 1.25,
  turn: 2.2,
  walkSpeed: 2.53,
  run: 9.5,
  stopAt: 10,
  pauseMs: 750,
  parry: { ms: 1500, push: 1 },
  weak: { feu: 0, eau: 2, foudre: 2, glace: 1, dragon: 3 },
  frail: { poison: 1, paralysie: 2, sommeil: 2, explosion: 2 },
  gait: { jerk: [0.6, 0.85], jerkMs: 400, pause: [30, 180], lookMs: 170, slack: 0.42, arc: 0.9, aim: 0.7 },
  rage: { ...MOOD, cry: 'fury', pauseMs: 450, chains: {} },
  combos: {
    max: [3, 4],
    after: {
      snap: [{ to: 'cleave', chance: 0.25, angry: 0.35, d: [4.5, 13] }, { to: 'bite', chance: 0.2, angry: 0.3, d: [6, 13], a: [0, 0.6] }],
      cleave: [{ to: 'lash', chance: 0.4, angry: 0.7, d: [0, 14] }], // la queue repasse dans l'autre sens, et il se retrouve de face
      lash: [{ to: 'snap', chance: 0, angry: 0.35, d: [4, 12], a: [0, 0.9] }],
      bite: [{ to: 'cleave', chance: 0, angry: 0.4, d: [4.5, 13] }],
      pounce: [{ to: 'snap', chance: 0.4, d: [4, 12], a: [0, 0.9] }, { to: 'cleave', chance: 0.25, angry: 0.4, d: [4.5, 13] }],
      charge: [{ to: 'cleave', chance: 0.45, angry: 0.65, d: [4.5, 14] }], // il t'a dépassé : la queue balaie derrière lui
      hop: [{ to: 'pounce', chance: 0.45, d: [8, 24], a: [0, 0.8] }, { to: 'charge', chance: 0.3, d: [13, 42], a: [0, 0.8] }, { to: 'breath', chance: 0.25, d: [8, 26], a: [0, 0.6] }], // il ne recule que pour mieux sauter
      gust: [{ to: 'pounce', chance: 0.3, angry: 0.45, d: [8, 24], a: [0, 0.8] }, { to: 'breath', chance: 0, angry: 0.4, d: [8, 26], a: [0, 0.6] }], // le vent te pousse là où il arrive
      flip: [{ to: 'flip', chance: 0, angry: 0.5, d: [4, 16], a: [0, 0.7] }],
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
    { // le coup de tous les jours : il part vite, il ne fait pas tomber
      id: 'snap', total: 1850, rest: { at: 1050, ms: 450, sway: 200 }, flow: 900, damage: 15, active: [[600, 690]], aims: (ms) => ms < 200,
      range: (d, a) => d >= 5 && d < 12.5 && a < 0.8, weight: 1.6,
    },
    {
      id: 'cleave', low: true, fells: 7, total: 3500, rest: { at: 1670, ms: 1400, sway: 300 }, flow: 1500, spin: { from: 950, to: 1300, by: BACK, behind: 1.2 }, damage: 35, active: [[970, 1330]], aims: (ms) => ms < 700,
      // Collé à ses pattes, le cleave passe au-dessus : il le tente encore parfois, c'est une ouverture pour le joueur.
      range: (d, a, random) => (d > 4.5 || random() < 0.35) && d < 14 && (d < 8.5 || a > 0.7 || random() < 0.6),
      broken: { part: 'queue', within: 9.5 }, // tranchée, elle ne porte plus loin
    },
    { // le retour de la queue : seulement après un premier passage
      id: 'lash', low: true, fells: 7, total: 3300, rest: { at: 1370, ms: 1500, sway: 300 }, flow: 1200, spin: { from: 620, to: 950, by: -BACK, behind: 1.2 }, damage: 26, active: [[640, 980]], aims: () => false,
      range: () => false, broken: { part: 'queue', within: 9.5 },
    },
    {
      id: 'bite', fells: 5, total: 4300, rest: { at: 2850, ms: 800, sway: 450 }, flow: 2600, damage: 25, active: BITES.map((b) => [b - 50, b + 40]),
      aims: (ms) => ms < BITES[2] && !BITES.some((b) => ms > b - 450 && ms < b + 180), // la gueule s'ouvre = il ne vise plus ; les deux premières partent sur la même ligne
      range: (d, a) => d >= 6 && d < 13.5 && a < 0.6,
    },
    { id: 'gust', low: true, fells: 8, total: 2700, rest: { at: 1650, ms: 400, sway: 200 }, flow: 1500, damage: 15, active: [[940, 990]], aims: (ms) => ms < 500, range: (d, _, random) => d < 5.5 && random() < 0.6, push: 7 },
    { // il ramasse ses pattes, puis il est sur toi
      id: 'pounce', fells: 5, total: 2500, rest: { at: 1320, ms: 700, sway: 250 }, flow: 1240, damage: 24, active: [[930, 1040]], aims: (ms) => ms < 300, // en l'air, elle passe au-dessus : ce sont les griffes qui retombent qui blessent
     
      range: (d, a) => d >= 9 && d < 21 && a < 0.6, rush: { from: 740, to: 1000, skid: 120, past: -5, min: 10, max: 50 }, weight: 1.5, push: 3,
    },
    { id: 'hop', total: 1000, flow: 640, damage: 0, active: [], aims: (ms) => ms < 200, leap: { from: 200, to: 560, by: -11 }, range: (d, a, random) => d < 8 && a < 1.6 && random() < 0.4 }, // il se dégage d'un bond
    { // à partir de la première rage : tout son corps se retourne, la queue passe par-dessous et fouette devant lui
      id: 'flip', fells: 10, total: 3900, rest: { at: 2000, ms: 1400, sway: 300 }, flow: 1850, damage: 42, active: [[935, 1030]], aims: (ms) => ms < 540, after: 1,
      range: (d, a) => d >= 4 && d < 14 && a < 0.6, broken: { part: 'queue', within: 0 }, weight: 1.3, // tranchée, elle ne la tente plus
    },
    {
      id: 'dive', fells: 6, total: 5900, rest: { at: 3530, ms: 1500, sway: 500 }, damage: 40, active: [[2370, 2450]], aims: (ms) => ms < 1900,
      range: (d, _, random) => (d > 13.5 && d < 38) || (d < 5.5 && random() < 0.25), // de loin ; parfois aussi pour se dégager d'un joueur collé
      broken: { part: 'ailes', within: 0 }, // déchirées, elles ne le portent plus
      flight: { from: 500, lock: 1900, to: 2400, speed: 24, ahead: 5.28 },
    },
    { // va chercher qui reste loin ; elle ne vise plus 300 ms avant de partir
      id: 'charge', fells: 7, total: 3950, rest: { at: 2600, ms: 1050, sway: 350 }, flow: 2050, damage: 30, active: [[800, 2000]], aims: (ms) => ms < 500, range: (d, a) => d > 13 && d < 42 && a < 0.7,
      rush: { from: 800, to: 1750, skid: 350, past: 6, min: 20, max: 38 }, again: { max: 2, beyond: 9, chance: 0.7 }, weight: 2, push: 3,
    },
    // À plusieurs, chaque boule vise un joueur différent. Sous sa gueule, elles passent au-dessus : s'approcher est la réponse.
    {
      id: 'embers', total: 3450, rest: { at: 2450, ms: 400, sway: 200 }, damage: 17, active: [], aims: (ms) => ms < 1850, range: (d, a) => d > 12.5 && d < 65 && a < 0.7,
      shoots: { muzzle: 8.05, volleys: [{ at: 750, kind: 'ball' }, { at: 1250, kind: 'ball' }, { at: 1950, kind: 'ball', fan: 5 }] },
    },
    { id: 'breath', steady: true, fells: 4, total: 4300, rest: { at: 2800, ms: 1000, sway: 400 }, damage: 26, active: [[1050, 2050]], aims: (ms) => ms < 700, range: (d, a) => d > 8 && d < 26 && a < 0.5 },
    { // même contre un joueur collé : il doit frapper en bougeant
      id: 'rain', total: 4300, rest: { at: 3300, ms: 500, sway: 250 }, damage: 17, active: [], aims: (ms) => ms < 600, range: (d, _, random) => random() < (d > 6 ? 0.35 : 0.2),
      shoots: { muzzle: 1.9, volleys: [900, 1250, 1600, 1950, 2300].map((at) => ({ at, kind: 'drop', extra: 2 })) },
    },
    { id: 'fury', total: 2600, damage: 0, active: [], aims: (ms) => ms < 500, range: () => false }, // cri de rage : ne blesse pas, voir `rage`
  ],
};

/** Piétinement : poing gauche, poing droit, puis tout le corps. */
export const STOMPS = [900, 1450, 2450];

export const BEHEMOTH: BossSheet = {
  id: 'behemoth',
  retired: true, // à refaire : trop grand, corps en cylindre, peu d'attaques (docs/BOSS.md)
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
/** Ceux qu'on peut chasser. */
export const HUNTED: string[] = Object.keys(BOSSES).filter((id) => !BOSSES[id].retired);
/** Le premier monstre proposé. */
export const FIRST_FOE = 'minotaure';
