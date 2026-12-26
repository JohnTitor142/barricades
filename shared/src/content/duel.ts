// Duel de force : lame contre gueule. Le monstre pousse sans cesse, chaque appui repousse. `push` va de 0 (perdu) à 1 (gagné).

export const DUEL = {
  start: [0.4, 0.4, 0.5, 0.6], // avance au départ, selon le niveau de la charge lâchée
  graceMs: 450, // le temps de comprendre et de commencer à appuyer : il ne pousse pas encore
  press: 0.09, // gagné par appui
  gapMs: 60, // deux appuis plus rapprochés ne comptent qu'une fois
  drain: 0.4, // perdu par seconde : il faut 4,5 appuis par seconde pour tenir
  harder: 0.12, // il pousse d'autant plus fort à chaque duel qu'il a déjà perdu
  hardest: 1.36,
  maxMs: 4500, // ensuite, celui qui mène l'emporte
  downMs: 3000, // le monstre reste à terre
  fells: 6, // m : le chasseur vaincu est projeté
} as const;
/** Force avec laquelle il pousse, selon les duels qu'il a déjà perdus. */
export const strain = (won: number): number => DUEL.drain * Math.min(DUEL.hardest, 1 + DUEL.harder * won);
/** Ce que le duel retient : le coup interrompu, qui repart si on gagne, et l'attaque arrêtée, qui passe si on perd. */
export interface Duel { push: number; drain: number; since: number; blow: number; away: number; fells: number; move: string; charge: number; at: number; struck: number[] }
