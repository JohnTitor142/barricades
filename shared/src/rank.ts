// Le niveau du compte et les monstres qu'il ouvre. PUR. Règle voulue : on n'est jamais obligé de refaire un monstre pour avancer
// (vérifié dans rank.test.ts), et un rang s'ouvre dès qu'on peut fabriquer l'équipement du précédent.
import { BOSSES } from './content/bosses.ts';
import { LOST_PAY, MOST_GOLD, PAY } from './content/monnaie.ts';
import type { Save } from './loot.ts';
import { pin } from './primes.ts';

/** Niveau de compte qui ouvre chaque rang de monstre. */
export const OPENS = [1, 4, 8, 12];
export const LEVEL_XP = 100;
export const XP = { win: 100, peer: 130, loss: 40 }; // peer : victoire sur un monstre du plus haut rang ouvert, ou au-dessus ; loss : au plus, selon les dégâts faits
export const MOST_XP = 99_999;

export const levelOf = (xp: number): number => 1 + Math.floor(xp / LEVEL_XP);
export const rankAt = (xp: number): number => OPENS.filter((level) => levelOf(xp) >= level).length;
/** Ouvert par le niveau, ou parce qu'on l'a déjà vaincu (chez un ami). */
export const isOpen = (s: Save, id: string): boolean => BOSSES[id].rank <= rankAt(s.xp) || (s.kills[id] ?? 0) > 0;
export const openFoes = (s: Save): string[] => Object.keys(BOSSES).filter((id) => isOpen(s, id));

/** Une sauvegarde d'avant les niveaux : le rang des monstres dont on a des matériaux, dans le sac ou dans ce qu'on a fabriqué. */
export function xpFor(materials: Iterable<string>): number {
  const had = new Set(materials);
  const best = Math.max(1, ...Object.values(BOSSES).filter((b) => [b.trophy, ...b.parts.map((p) => p.gives)].some((bag) => Object.keys(bag).some((m) => had.has(m)))).map((b) => b.rank));
  return (OPENS[best - 1] - 1) * LEVEL_XP;
}

/** Une chasse finie. share : part de ses points de vie qu'on lui a prise ; ms : durée ; gem : sa queue a déjà donné la gemme. */
export interface Hunt { foe: string; won: boolean; share: number; ms: number; gem?: boolean }
export function gainOf(xp: number, { foe, won, share }: Hunt): number {
  return won ? (BOSSES[foe].rank >= rankAt(xp) ? XP.peer : XP.win) : Math.floor(XP.loss * Math.max(0, Math.min(1, share)));
}
/** Les écus d'une chasse. */
export const payOf = ({ foe, won, share }: Pick<Hunt, 'foe' | 'won' | 'share'>): number => Math.floor(PAY[BOSSES[foe].rank - 1] * (won ? 1 : LOST_PAY * Math.max(0, Math.min(1, share))));
/** L'expérience, les écus, le repas digéré, le nombre de victoires, le meilleur temps, et les victoires sans gemme ; de nouvelles commandes au panneau. */
export function record(s: Save, hunt: Hunt): Save {
  const next = { ...s, gold: Math.min(MOST_GOLD, s.gold + payOf(hunt)), meal: null, xp: Math.min(MOST_XP, s.xp + gainOf(s.xp, hunt)) };
  if (!hunt.won) return next;
  const ms = Math.max(1, Math.round(hunt.ms));
  const orders = pin(s.orders, openFoes(next), ms + s.xp);
  return { ...next, orders, kills: { ...s.kills, [hunt.foe]: (s.kills[hunt.foe] ?? 0) + 1 }, best: { ...s.best, [hunt.foe]: Math.min(s.best[hunt.foe] ?? ms, ms) }, dry: hunt.gem ? s.dry : { ...s.dry, [hunt.foe]: (s.dry[hunt.foe] ?? 0) + 1 } };
}
