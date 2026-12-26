// Ce que chacun a fait dans une chasse, pour le bilan. PUR.
// À plusieurs, le serveur compte ce qui touche le monstre (il voit tous les coups) ; chaque page lui dit ce qui la regarde (`Own`).
import { type Boss, isBroken } from './boss.ts';

export interface Tally {
  dealt: number; // dégâts faits
  top: number; // son plus gros coup
  heads: number; // coups à la tête
  broken: number; // parties cassées
  bursts: number; // plaies éclatées
  perfect: number; // gardes parfaites
  dodges: number; // attaques traversées
  hits: number; // coups reçus
  taken: number; // dégâts reçus
  falls: number; // fois à terre
  potions: number;
}
/** Ce que seule la page du joueur sait. */
const OWN = ['perfect', 'dodges', 'hits', 'taken', 'potions'] as const;
export type Own = number[];
export interface Hunter { id: number; name: string; tally: Tally }

export const newTally = (): Tally => ({ dealt: 0, top: 0, heads: 0, broken: 0, bursts: 0, perfect: 0, dodges: 0, hits: 0, taken: 0, falls: 0, potions: 0 });

/** Un coup porté : `blow` l'applique au monstre, on compte ce que ça a changé. */
export function strike(t: Tally, b: Boss, part: string, burst: boolean, blow: () => void): void {
  const broken = () => b.sheet.parts.filter((p) => isBroken(b, p.id)).length;
  const [hp, parts] = [b.hp, broken()];
  blow();
  const lost = Math.round(hp - b.hp);
  t.dealt += lost;
  t.top = Math.max(t.top, lost);
  t.broken += broken() - parts;
  if (part === 'tête') t.heads++;
  if (burst) t.bursts++;
}

export const ownOf = (t: Tally): Own => OWN.map((k) => Math.round(t[k]));
/** Vrai si le message est bien formé ; il est alors recopié. */
export function takeOwn(t: Tally, said: unknown): boolean {
  if (!Array.isArray(said) || said.length !== OWN.length || !said.every((v) => Number.isInteger(v) && v >= 0 && v < 1e6)) return false;
  OWN.forEach((k, i) => { t[k] = said[i]; });
  return true;
}
