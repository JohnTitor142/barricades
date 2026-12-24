// Le personnage et sa première arme (épée lourde). Valeurs de départ, à régler en jouant : tout est ici.
// Chaque attaque = préparation (windup) / active / récupération (recovery), en millisecondes.
// chain = à partir de ce moment DANS la récupération, l'action suivante (mémorisée) peut partir.

export const HUNTER = {
  radius: 16,
  hp: 100,
  speed: 220, // px/s
  stamina: 100,
  staminaRegen: 45, // par seconde
  staminaDelay: 600, // ms sans dépense avant que l'endurance remonte
  bufferMs: 150, // un appui un peu trop tôt est gardé ce temps-là
  hurtMs: 350, // étourdi après un coup reçu
  hurtPush: 260, // vitesse du recul (px/s)
  graceMs: 400, // intouchable juste après l'étourdissement
  respawnMs: 2000,
  respawnGraceMs: 1500,
};

export const ROLL = {
  ms: 500,
  iframeFrom: 40, // invincibilité (« i-frames ») de 40 à 290 ms après le départ
  iframeTo: 290,
  distance: 190,
  stamina: 25,
  chain: 420, // une attaque mémorisée peut partir à partir d'ici
};

export type MoveId = 'light1' | 'light2' | 'heavy' | 'finisher';

export interface Move {
  name: string;
  windup: number;
  active: number;
  recovery: number;
  chain: number;
  damage: number;
  stamina: number;
  reach: number; // depuis le centre du personnage
  halfAngle: number; // radians
  lunge: number; // pas en avant (px), réparti sur préparation + active
  chargeMs?: number; // maintenir le bouton : la préparation s'allonge jusqu'à ce temps en plus
  chargeBonus?: number; // dégâts x (1 + bonus) à pleine charge
}

const DEG = Math.PI / 180;

export const MOVES: Record<MoveId, Move> = {
  light1: { name: 'Léger 1', windup: 150, active: 90, recovery: 260, chain: 100, damage: 20, stamina: 12, reach: 78, halfAngle: 55 * DEG, lunge: 18 },
  light2: { name: 'Léger 2', windup: 150, active: 90, recovery: 300, chain: 120, damage: 24, stamina: 12, reach: 78, halfAngle: 55 * DEG, lunge: 18 },
  heavy: { name: 'Lourd', windup: 420, active: 120, recovery: 480, chain: 300, damage: 48, stamina: 25, reach: 96, halfAngle: 65 * DEG, lunge: 30, chargeMs: 800, chargeBonus: 1 },
  finisher: { name: 'Final', windup: 300, active: 110, recovery: 460, chain: 280, damage: 62, stamina: 22, reach: 100, halfAngle: 75 * DEG, lunge: 40 },
};

/** Enchaînements : après tel coup, tel bouton donne tel coup (léger, léger, lourd = coup final). */
export const COMBOS: Record<MoveId, { light: MoveId; heavy: MoveId }> = {
  light1: { light: 'light2', heavy: 'heavy' },
  light2: { light: 'light1', heavy: 'finisher' },
  heavy: { light: 'light1', heavy: 'heavy' },
  finisher: { light: 'light1', heavy: 'heavy' },
};
