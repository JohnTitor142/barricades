// Plaies : frapper la même zone l'entame, jusqu'à y ouvrir une plaie où chaque coup fait plus mal, un moment. PUR.
// Une seule plaie à la fois ; chaque plaie laisse une cicatrice, et rouvrir au même endroit coûte plus cher : il faut changer de zone.
// Branché dans boss.ts (hurtBoss, moveBoss). Les valeurs sont dans la fiche du monstre (content/bosses.ts, `wound`).

export interface WoundRules {
  share: number; // dégâts pour ouvrir, en part des points de vie de départ
  tough: Record<string, number>; // zones plus dures à entamer (1 par défaut)
  growth: number; // hausse par cicatrice (0,5 = +50 %)
  holdMs: number; // délaissée plus longtemps, la zone se remet…
  fadeMs: number; // …et repart de zéro en ce temps
  openMs: number; // durée de la plaie
  factor: number; // dégâts multipliés sur la plaie
}
interface Sore { value: number; idle: number; scars: number } // value : de 0 à 1 = la plaie s'ouvre
export interface Wounds { zones: Record<string, Sore>; open: { zone: string; left: number } | null }

export const createWounds = (): Wounds => ({ zones: {}, open: null });
/** Dégâts à infliger à cette zone pour l'ouvrir, depuis zéro. */
export const woundNeed = (w: Wounds, zone: string, full: number, r: WoundRules): number => r.share * (r.tough[zone] ?? 1) * full * (1 + r.growth * (w.zones[zone]?.scars ?? 0));

/** Un coup touche cette zone. Vrai si la plaie s'ouvre. Tant qu'une plaie est ouverte, aucune autre zone ne s'entame. */
export function bruise(w: Wounds, zone: string, damage: number, full: number, r: WoundRules): boolean {
  if (w.open) return false;
  const sore = (w.zones[zone] ??= { value: 0, idle: 0, scars: 0 });
  sore.value += damage / woundNeed(w, zone, full, r);
  sore.idle = 0;
  if (sore.value < 1) return false;
  sore.value = 0;
  sore.scars++;
  w.open = { zone, left: r.openMs };
  return true;
}

export function tickWounds(w: Wounds, ms: number, r: WoundRules): void {
  if (w.open && (w.open.left -= ms) <= 0) w.open = null;
  for (const s of Object.values(w.zones)) if ((s.idle += ms) > r.holdMs) s.value = Math.max(0, s.value - ms / r.fadeMs);
}

export const woundFactor = (w: Wounds, zone: string, r?: WoundRules): number => (r && w.open?.zone === zone ? r.factor : 1);

/** Ce qu'il faut montrer : la plaie ouverte (left > 0), sinon la zone la plus entamée. */
export interface WoundView { zone: string; left: number; sore: number }
export function woundView(w: Wounds): WoundView {
  if (w.open) return { zone: w.open.zone, left: w.open.left, sore: 1 };
  const [zone, sore] = Object.entries(w.zones).reduce<[string, number]>((best, [id, s]) => (s.value > best[1] ? [id, s.value] : best), ['', 0]);
  return { zone, left: 0, sore };
}
/** L'inverse, pour la page qui suit le serveur : juste de quoi montrer la même chose. */
export const seenWounds = ({ zone, left, sore }: WoundView): Wounds => ({ zones: zone ? { [zone]: { value: left > 0 ? 0 : sore, idle: 0, scars: 0 } } : {}, open: left > 0 ? { zone, left } : null });
