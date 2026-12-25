// Règles à plusieurs : se bousculer, se pousser d'un coup d'arme (jamais de dégâts entre alliés), se relever.
import { nextRandom } from './math.ts';
import { type Slayer, guarding } from './slayer.ts';

export const COOP = {
  maxPlayers: 4,
  lives: 3, // celles de l'équipe
  bodyRadius: 0.45,
  softDepth: 0.55, // chevauchement permis en poussant (m)
  downMs: 15_000, // à terre : au-delà, une vie de moins
  liftMs: 2_500, // pour relever un allié, en restant à côté
  liftRange: 2.2,
  liftHp: 40,
  respawnMs: 2_000,
  shoveMs: 300,
  rollShove: 2, // bourrade donnée en roulant dans un allié (m)
};

const WEIGHT: Record<string, number> = { epee: 1.2, lames: 0.8, lance: 1.5, arc: 0.9 };
export type Body = Pick<Slayer, 'x' | 'y' | 'action'> & { weapon: { id: string }; moving?: boolean };

/** Écu levé, on tient sa place ; qui avance ou roule pousse qui est immobile. */
const weight = (b: Body): number => (WEIGHT[b.weapon.id] ?? 1) * (b.action === 'guard' ? 3 : b.action === 'roll' ? 4 : b.action === 'dead' ? 0.6 : b.moving ? 3 : 1);

/** Déplacement que MOI je subis en un pas de 1/60 s. Chacun calcule le sien, en voyant l'autre avec un peu de retard :
 *  doux au bord (le plus lourd bouge le moins), ferme au cœur, sinon la latence laisserait les corps se traverser. */
export function bodyPush(me: Body, other: Body, tieBreak: number): { x: number; y: number } {
  let [dx, dy] = [me.x - other.x, me.y - other.y];
  let d = Math.hypot(dx, dy);
  const overlap = 2 * COOP.bodyRadius - d;
  if (overlap <= 0) return { x: 0, y: 0 };
  if (d < 1e-3) { dx = tieBreak; dy = 0; d = 1; } // exactement au même endroit : chacun de son côté
  const soft = (0.5 * overlap * weight(other)) / (weight(me) + weight(other));
  const push = Math.max(soft, overlap - COOP.softDepth);
  return { x: (dx / d) * push, y: (dy / d) * push };
}

/** Mètres dont un coup repousse un allié. Un coup chargé l'envoie loin, une entaille le bouscule à peine. */
export const shoveOf = (damage: number, tackle: boolean): number => (tackle ? 3 : Math.max(0.25, Math.min(4, damage / 40)));
/** Derrière son écu, on recule trois fois moins. */
export const shoveTaken = (s: Slayer, metres: number): number => metres * (guarding(s) ? 0.35 : 1);

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // sans I, L, O
export function roomCode(state: { seed: number }): string {
  return Array.from({ length: 4 }, () => LETTERS[Math.floor(nextRandom(state) * LETTERS.length)]).join('');
}
