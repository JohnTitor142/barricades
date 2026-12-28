// Altérations d'état d'un monstre : poison, paralysie, sommeil, explosion. PUR.
// Les coups remplissent une jauge par altération. Pleine, l'altération se déclenche, et la suivante demandera davantage.
// Paralysie et sommeil attendent qu'il ait les pattes au sol. Branché dans boss.ts (hurtBoss, moveBoss).
import { AILMENT_CHANCE, AILMENT_RULES, AILMENT_STARS, type Ailment, BLAST_SHARE, ELEMENT_DRAW, ELEMENT_HEAD, ELEMENT_ZONE, type Element, PARALYSIS_MS, POISON, POISON_EVERY, SLEEP, type Stars } from './content/elements.ts';
import type { TrapKind } from './content/traps.ts';

/** Ce qui peut l'immobiliser : une altération, ou un piège (gear.ts). */
export type Hold = 'paralysie' | 'sommeil' | TrapKind;
/** Ce que porte une arme : l'une ou l'autre, avec le chiffre de sa fiche. */
export interface Charge { kind: Element | Ailment; value: number }
export interface Ailing {
  gauges: Partial<Record<Ailment, number>>; // accumulation, dans l'unité des règles
  times: Partial<Record<Ailment, number>>; // combien de fois déjà
  held: { kind: Hold; left: number; whole: number } | null; // ce qui l'immobilise
  poison: number; // ms restantes
  bite: number; // part de ses points de vie de départ perdue à chaque morsure
  tick: number; // ms avant la prochaine morsure du poison
  flare: { n: number; kind: Ailment | ''; part: string }; // la dernière à s'être déclenchée ; n change à chaque fois
}
export const createAiling = (): Ailing => ({ gauges: {}, times: {}, held: null, poison: 0, bite: 0, tick: 0, flare: { n: 0, kind: '', part: 'corps' } });

/** Dégâts d'élément d'un coup : les mêmes que le coup soit fort ou faible, sauf à l'arc. `draw` : niveau de charge d'une flèche. */
export const elementDamage = (value: number, stars: Stars, head: boolean, draw?: number): number => (value / 10) * ELEMENT_ZONE[stars] * (head ? ELEMENT_HEAD : 1) * (draw === undefined ? 1 : ELEMENT_DRAW[draw]);

/** Accumulation nécessaire pour la prochaine fois. `scale` : ses points de vie par rapport à un joueur seul. */
export function ailmentNeed(a: Ailing, kind: Ailment, stars: Stars, scale = 1): number {
  const r = AILMENT_RULES[kind];
  return Math.min(r.most, r.need + r.growth * (a.times[kind] ?? 0)) * AILMENT_STARS[stars] * scale;
}

/** Un coup dépose son altération. `luck` : tirage de 0 à 1 ; `sure` : une flèche en dépose toujours. Pas pendant qu'elle agit déjà. */
export function afflict(a: Ailing, kind: Ailment, value: number, stars: Stars, luck: number, sure = false): void {
  if (!stars || (!sure && luck >= AILMENT_CHANCE) || a.held?.kind === kind || (kind === 'poison' && a.poison > 0)) return;
  a.gauges[kind] = (a.gauges[kind] ?? 0) + value / 10;
}

/** Une jauge pleine se déclenche. `able` : on peut l'immobiliser maintenant. Rend ce qui vient de se déclencher. */
export function flareUp(a: Ailing, frail: (kind: Ailment) => Stars, scale: number, able: boolean, part = 'corps'): Ailment | null {
  for (const kind of Object.keys(a.gauges) as Ailment[]) {
    const need = ailmentNeed(a, kind, frail(kind), scale);
    if (a.gauges[kind]! < need) continue;
    if (kind === 'paralysie' || kind === 'sommeil') {
      if (!able || a.held) { a.gauges[kind] = 1.15 * need; continue; } // ça attendra qu'il retombe : un peu de marge, la jauge baisse
      const ms = kind === 'sommeil' ? SLEEP.ms : PARALYSIS_MS;
      a.held = { kind, left: ms, whole: ms };
    }
    if (kind === 'poison') { const { ms, share } = POISON[frail(kind)]; Object.assign(a, { poison: ms, tick: POISON_EVERY, bite: (share * POISON_EVERY) / ms }); }
    a.gauges[kind] = 0;
    a.times[kind] = (a.times[kind] ?? 0) + 1;
    a.flare = { n: a.flare.n + 1, kind, part };
    return kind;
  }
  return null;
}
export const blastDamage = (full: number): number => Math.round(full * BLAST_SHARE);

/** Fait passer le temps. Rend les dégâts du poison pendant ce pas. */
export function tickAiling(a: Ailing, ms: number, full: number): number {
  for (const kind of Object.keys(a.gauges) as Ailment[]) a.gauges[kind] = Math.max(0, a.gauges[kind]! - (AILMENT_RULES[kind].fade * ms) / 1000);
  if (a.held && (a.held.left -= ms) <= 0) a.held = null;
  if (a.poison <= 0) return 0;
  a.poison = Math.max(0, a.poison - ms);
  if ((a.tick -= ms) > 0) return 0;
  a.tick += POISON_EVERY;
  return Math.max(1, Math.round(full * a.bite));
}

/** Ce que multiplie le coup qui le réveille. */
export const wakeFactor = (a: Ailing): number => (a.held?.kind === 'sommeil' ? SLEEP.wake : 1);

/** Ce que voit une page qui suit le serveur. gauges : de 0 à 1. */
export interface AilingView { gauges: [Ailment, number][]; held: [Hold, number, number] | 0; poison: number; flare: [number, Ailment | '', string] }
export function ailingView(a: Ailing, frail: (kind: Ailment) => Stars, scale: number): AilingView {
  const gauges = (Object.keys(a.gauges) as Ailment[]).filter((k) => a.gauges[k]! > 0).map((k): [Ailment, number] => [k, Math.min(1, Math.round((100 * a.gauges[k]!) / ailmentNeed(a, k, frail(k), scale)) / 100)]);
  return { gauges, held: a.held ? [a.held.kind, Math.round(a.held.left), a.held.whole] : 0, poison: Math.round(a.poison), flare: [a.flare.n, a.flare.kind, a.flare.part] };
}
