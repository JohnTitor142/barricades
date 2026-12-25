// Étourdissement façon Monster Hunter (Rise et World). PUR : pas d'horloge, l'appelant donne les millisecondes.
// Étape 1 : une jauge se remplit sous les dégâts, les coups dans le dos comptent davantage.
// Étape 2 : une fois la jauge pleine, seul un coup à la tête déclenche l'étourdissement.
// Chaque étourdissement suivant demande plus de dégâts. Rien ne se vide avec le temps (à décider en jouant).
// Branché dans boss.ts (hurtBoss). Valeurs réglées avec tools/duel.mjs, à confirmer en jouant : voir docs/MONSTER_HUNTER.md.

export interface StaggerRules {
  threshold: number; // dégâts (après multiplicateurs) pour remplir la jauge la première fois
  growth: number; // hausse de seuil par étourdissement déjà subi (0,5 = +50 %)
  backFactor: number; // coup dans le dos : ce facteur, appliqué aux dégâts de la jauge
  stunMs: number; // durée de l'étourdissement
}

export const STAGGER: StaggerRules = { threshold: 400, growth: 0.5, backFactor: 1.5, stunMs: 5000 }; // 7,5 s dans Monster Hunter ; ici, le Béhémoth passait la moitié du combat au sol

/** Seuil à la mesure du monstre : à plusieurs, il a plus de points de vie et encaisse d'autant plus. */
export const STAGGER_SHARE = 0.15;
export const staggerRules = (hp: number): StaggerRules => ({ ...STAGGER, threshold: Math.round(hp * STAGGER_SHARE) });

export interface Stagger {
  buildup: number; // dégâts accumulés vers le prochain étourdissement
  stuns: number; // étourdissements déjà subis
  left: number; // ms d'étourdissement restantes, 0 = debout
  whole: number; // durée totale de cette chute (ms)
}

export const createStagger = (): Stagger => ({ buildup: 0, stuns: 0, left: 0, whole: 0 });

/** Dégâts nécessaires pour le prochain étourdissement. */
export const needed = (s: Stagger, r: StaggerRules = STAGGER): number => r.threshold * (1 + r.growth * s.stuns);

export const stunned = (s: Stagger): boolean => s.left > 0;

/** Jauge de 0 à 1 ; à 1, la tête est à frapper. */
export const gauge = (s: Stagger, r: StaggerRules = STAGGER): number => Math.min(1, s.buildup / needed(s, r));

/** Un coup touche le monstre. Renvoie vrai si cela le fait tomber étourdi. */
export function hitStagger(s: Stagger, damage: number, hit: { head: boolean; back: boolean }, r: StaggerRules = STAGGER): boolean {
  if (stunned(s)) return false; // déjà à terre : ni jauge ni nouvel étourdissement
  s.buildup += damage * (hit.back ? r.backFactor : 1);
  if (s.buildup < needed(s, r) || !hit.head) return false; // jauge pleine : il faut encore la tête
  s.stuns += 1;
  s.buildup = 0;
  topple(s, r.stunMs);
  return true;
}

/** Il s'écroule, sans que la jauge y soit pour rien : une partie vient de casser. */
export function topple(s: Stagger, ms: number): void { s.left = s.whole = ms; }

/** Fait passer le temps. */
export function tickStagger(s: Stagger, ms: number): void {
  s.left = Math.max(0, s.left - ms);
}
