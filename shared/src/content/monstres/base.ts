// De quoi écrire la fiche d'un monstre en peu de lignes. Un fichier par monstre dans ce dossier ; index.ts les rassemble.
import type { WoundRules } from '../../wound.ts';
import type { BossAttack, BossSheet, Rage } from '../bosses.ts';
import type { Material } from '../materials.ts';

/** Agrandissement de base des modèles : à 1,39, le chasseur a la taille prévue dans Blender. */
export const BOSS_SIZE = 1.39;

/** Un monstre : sa fiche, et les matériaux que lui seul laisse. */
export interface Monstre { sheet: BossSheet; materials: Record<string, Material> }

type Extra = Partial<Omit<BossAttack, 'id' | 'total' | 'damage' | 'active' | 'aims' | 'range'>>;
interface When {
  d: [number, number]; // distance de la cible (m), de… à
  a?: [number, number]; // écart à son axe (radians, de 0 = devant à π = derrière) ; partout par défaut
  often?: number; // chances de la tenter quand elle est possible (1 par défaut)
}
/** Une attaque. `aims` : il suit sa cible jusqu'à cet instant (ms) ; une liste : [jusqu'à, puis de, à, de, à…]. */
export function attack(id: string, total: number, damage: number, active: [number, number][], aims: number | number[], { d, a = [0, Math.PI], often = 1 }: When, extra: Extra = {}): BossAttack {
  const spans = typeof aims === 'number' ? [aims] : aims;
  const aiming = (ms: number) => ms < spans[0] || spans.some((from, i) => i % 2 === 1 && ms >= from && ms < spans[i + 1]);
  return { id, total, damage, active, aims: aiming, range: (distance, angle, random) => distance >= d[0] && distance < d[1] && angle >= a[0] && angle <= a[1] && (often === 1 || random() < often), ...extra };
}
/** Jamais de lui-même : seulement à la suite d'un autre coup. */
export const NEVER: When = { d: [Infinity, Infinity] };
/** Le cri de rage : tous durent autant et hurlent au même instant (820 ms), voir tools/blender/bete.py. */
export const CRY: BossAttack = attack('rage', 2600, 0, [], 500, { d: [Infinity, Infinity] });
/** Rage et fatigue : le même rythme pour tous. */
export const MOOD = { below: [0.75, 0.45, 0.2], ms: 45_000, tired: { ms: 12_000, pauseMs: 2600, haste: 1.5 }, calm: 0.6, pauseMs: 600, haste: 0.75 };
/** Ses rages (`MOOD`). `chains` : ce coup, puis aussitôt cet autre. */
export const rage = (chains: Rage['chains'] = {}): Rage => ({ ...MOOD, cry: 'rage', chains });

/** Plaies : les mêmes règles que la Vouivre. */
export const WOUND: WoundRules = { share: 0.07, tough: { tête: 1.5, corps: 1.5 }, growth: 0.35, holdMs: 8000, fadeMs: 20_000, openMs: 30_000, factor: 1.3, solid: 0.06, burst: 6, tear: 0.35, reelMs: 1600 };
/** Allure de bête sur pattes ; jerkMs est aussi la durée des animations turn_L et turn_R. */
export const GAIT = { jerk: [0.52, 0.79] as [number, number], jerkMs: 520, pause: [60, 340] as [number, number], lookMs: 260, slack: 0.42, arc: 0.65, aim: 0.7 };
