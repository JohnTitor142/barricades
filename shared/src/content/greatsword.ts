// Le chasseur de la version 3D et sa grande épée. Distances en MÈTRES (P0 est en pixels), temps en ms.
// Un coup = préparation (windup) -> charge éventuelle, tant que le bouton est tenu -> frappes -> récupération.
// chain = temps après la dernière frappe à partir duquel le coup suivant (mémorisé) ou une roulade peut partir.

export const SLAYER = {
  radius: 0.3,
  hp: 100,
  run: 6.5, // arme rangée
  drawn: 4.2, // arme sortie : plus lent
  sprint: 9, // arme rangée seulement
  sheatheMs: 450,
  stamina: 100,
  staminaRegen: 45, // par seconde
  staminaDelay: 600,
  bufferMs: 200, // un appui un peu trop tôt est gardé ce temps-là
  hurtMs: 350,
  hurtPush: 7.7, // m/s
  graceMs: 400,
  respawnMs: 2000,
  respawnGraceMs: 1500,
  armorFactor: 0.5, // dégâts reçus pendant une charge d'épaule
};

export const DODGE = { ms: 500, iframeFrom: 40, iframeTo: 290, distance: 5.6, stamina: 25, chain: 420 };

/** Niveaux de charge : atteints après `at` ms tenues. Au-delà de `max`, le coup part tout seul, retombé au niveau 2. */
export const CHARGE = { at: [0, 350, 750, 1200], power: [1, 1.7, 2.7, 4], max: 1900, overLevel: 2 };

export type MoveId = 'draw' | 'chop' | 'strong' | 'true' | 'sweep' | 'rise' | 'tackle';

export interface Hit { from: number; to: number; power: number } // ms depuis la fin de la préparation

export interface Move {
  name: string;
  windup: number;
  hits: Hit[];
  chain: number;
  recovery: number;
  damage: number;
  reach: number;
  half: number; // demi-angle (radians)
  lunge: number; // avancée pendant la frappe
  charges: boolean;
  turn: number; // rad/s : on corrige sa visée pendant la préparation et la charge
  armor?: boolean; // encaisse sans broncher pendant la préparation et la frappe
}

const DEG = Math.PI / 180;

export const MOVES: Record<MoveId, Move> = {
  draw: { name: 'Entaille dégainée', windup: 380, hits: [{ from: 0, to: 90, power: 1 }], chain: 200, recovery: 700, damage: 34, reach: 3.1, half: 38 * DEG, lunge: 1.4, charges: true, turn: 3 },
  chop: { name: 'Entaille', windup: 420, hits: [{ from: 0, to: 90, power: 1 }], chain: 200, recovery: 700, damage: 34, reach: 3.1, half: 38 * DEG, lunge: 0.7, charges: true, turn: 3 },
  strong: { name: 'Entaille puissante', windup: 340, hits: [{ from: 0, to: 110, power: 1 }], chain: 240, recovery: 800, damage: 46, reach: 3.2, half: 60 * DEG, lunge: 1, charges: true, turn: 2.5 },
  true: { name: 'Vraie entaille', windup: 420, hits: [{ from: 0, to: 100, power: 0.3 }, { from: 480, to: 600, power: 1 }], chain: 500, recovery: 1300, damage: 75, reach: 3.4, half: 42 * DEG, lunge: 1.8, charges: true, turn: 2 },
  sweep: { name: 'Balayage', windup: 340, hits: [{ from: 0, to: 120, power: 1 }], chain: 240, recovery: 560, damage: 26, reach: 2.9, half: 100 * DEG, lunge: 0.5, charges: false, turn: 3 },
  rise: { name: 'Remontée', windup: 300, hits: [{ from: 0, to: 100, power: 1 }], chain: 260, recovery: 600, damage: 30, reach: 3, half: 45 * DEG, lunge: 0.4, charges: false, turn: 3 },
  tackle: { name: 'Charge d’épaule', windup: 180, hits: [{ from: 0, to: 180, power: 1 }], chain: 60, recovery: 380, damage: 14, reach: 1.4, half: 70 * DEG, lunge: 1.8, charges: false, turn: 0, armor: true },
};

/** Après tel coup, clic gauche ou clic droit donne tel coup. */
export const NEXT: Record<Exclude<MoveId, 'tackle'>, { left: MoveId; right: MoveId }> = {
  draw: { left: 'strong', right: 'sweep' },
  chop: { left: 'strong', right: 'sweep' },
  strong: { left: 'true', right: 'sweep' },
  true: { left: 'chop', right: 'sweep' },
  sweep: { left: 'chop', right: 'rise' },
  rise: { left: 'strong', right: 'sweep' },
};
/** La charge d'épaule remplace le coup qu'on chargeait et fait avancer l'enchaînement d'un cran. */
export const AFTER_TACKLE: Partial<Record<MoveId, MoveId>> = { draw: 'strong', chop: 'strong', strong: 'true', true: 'true' };
