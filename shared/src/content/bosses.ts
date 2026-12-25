// Fiches des monstres : temps des attaques (ms, les mêmes que dans tools/blender/*.py), dégâts, conditions.
// Ce qui dépend du modèle 3D (zones de touche, animations, sons) est dans client/src/maquette3d/foes.ts.

/** Les modèles sont agrandis d'autant : proportions voulues entre monstres et chasseurs. */
export const BOSS_SIZE = 1.39;

export interface BossAttack {
  id: string;
  total: number;
  damage: number;
  active: [number, number][]; // chaque passage ne touche qu'une fois
  aims: (ms: number) => boolean; // suit-il encore sa cible ?
  /** Quand il la choisit ; angle = écart à son axe, en radians ; random = tirage entre 0 et 1. */
  range: (distance: number, angle: number, random: () => number) => boolean;
  /** Qui est touché est repoussé d'autant de mètres. */
  push?: number;
  /** En l'air de `from` à `to` : il survole sa cible jusqu'à `lock`, à `speed` m/s ; `ahead` = où il tombe devant lui (modèle). */
  flight?: { from: number; lock: number; to: number; speed: number; ahead: number };
}
export interface BossSheet {
  id: string;
  hp: number; // pour un joueur seul, voir HP_SCALE
  walkSpeed: number; // m/s de l'animation de marche à vitesse normale, à l'échelle 1
  stopAt: number; // il avance jusqu'à cette distance (m)
  attacks: BossAttack[];
}

/** Points de vie selon le nombre de joueurs : un peu moins que proportionnel, à plusieurs on se gêne et on se relève. */
export const HP_SCALE = [1, 1.7, 2.4, 3];

export const BITES = [800, 1600, 2850];

export const VOUIVRE: BossSheet = {
  id: 'vouivre',
  hp: 5500,
  walkSpeed: 2.53,
  stopAt: 11,
  attacks: [
    {
      id: 'cleave', total: 3400, damage: 35, active: [[1050, 1850]], aims: (ms) => ms < 900,
      // Collé à ses pattes, le cleave passe au-dessus : il le tente encore parfois, c'est une ouverture pour le joueur.
      range: (d, a, random) => (d > 4.5 || random() < 0.4) && d < 14 && (d < 8.5 || a > 0.7 || random() < 0.7),
    },
    {
      id: 'bite', total: 4300, damage: 25, active: BITES.map((b) => [b - 50, b + 40]),
      aims: (ms) => ms < 2850 && !BITES.some((b) => ms > b - 450 && ms < b + 180), // la gueule s'ouvre = il ne vise plus
      range: (d, a) => d >= 6 && d < 13.5 && a < 0.6,
    },
    { id: 'gust', total: 3000, damage: 15, active: [[1190, 1240]], aims: (ms) => ms < 700, range: (d) => d < 5.5, push: 7 },
    {
      id: 'dive', total: 6000, damage: 40, active: [[3600, 3700]], aims: (ms) => ms < 3000,
      range: (d, _, random) => (d > 13.5 && d < 38) || (d < 5.5 && random() < 0.4), // de loin ; parfois aussi pour se dégager d'un joueur collé
      flight: { from: 700, lock: 3000, to: 3650, speed: 16, ahead: 5.28 },
    },
  ],
};

export const BEHEMOTH: BossSheet = {
  id: 'behemoth',
  hp: 3700,
  walkSpeed: 1.58,
  stopAt: 5.5,
  attacks: [{ id: 'slam', total: 3000, damage: 35, active: [[1350, 1370]], aims: (ms) => ms < 900, range: (d) => d < 8.3 }],
};

export const BOSSES: Record<string, BossSheet> = { vouivre: VOUIVRE, behemoth: BEHEMOTH };
