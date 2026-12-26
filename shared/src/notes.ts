// Le carnet de chasse : ce qu'il faut savoir d'une attaque, lu dans la fiche du monstre. Rien n'est écrit deux fois, le carnet suit donc les réglages.
import type { BossAttack, BossSheet } from './content/bosses.ts';

const FILM = 24; // images au plus par attaque

/** Ses coups, [début, fin] en ms ; un tir compte une demi-seconde, le temps qu'on le voie partir. */
export const blows = (a: BossAttack): [number, number][] =>
  [...a.active, ...(a.shoots?.volleys ?? []).map((v): [number, number] => [v.at, v.at + 500])].sort((x, y) => x[0] - y[0]);

/** Les distances (m) d'où il la tente, si on est à cet angle de son axe ; null : jamais. */
export function reach(a: BossAttack, angle: number): [number, number] | null {
  const able = Array.from({ length: 61 }, (_, d) => d).filter((d) => a.range(d, angle, () => 0));
  return able.length ? [able[0], able.at(-1)!] : null;
}

export interface Note {
  warn: number; // de son premier geste à son premier coup (ms)
  strike: number; // durée de son coup le plus bref (ms) ; 0 : un projectile, ou rien
  hits: number;
  open: number; // du dernier coup à la fin : là où on le punit (ms)
  ahead: [number, number] | null;
  behind: [number, number] | null;
  /** Ce qu'il peut enchaîner après, calme ou en rage. */
  next: string[];
  angry: string[]; // en rage seulement
}

export function noteOf(sheet: BossSheet, a: BossAttack): Note {
  const all = blows(a);
  const last = Math.max(0, ...a.active.map(([, to]) => to), ...(a.shoots?.volleys ?? []).map((v) => v.at));
  const links = sheet.combos?.after[a.id] ?? [];
  const chained = sheet.combos ? undefined : sheet.rage?.chains[a.id]; // sans suites à lui : une seule, en rage
  return {
    warn: all[0]?.[0] ?? 0,
    strike: a.active.length ? Math.min(...a.active.map(([from, to]) => to - from)) : 0,
    hits: all.length,
    open: a.total - last,
    ahead: reach(a, 0),
    behind: reach(a, Math.PI),
    next: links.filter((l) => l.chance).map((l) => l.to),
    angry: [...links.filter((l) => !l.chance).map((l) => l.to), ...(chained ? [chained.to] : [])],
  };
}

/** Les instants à filmer, serrés autour des coups, larges ailleurs ; le dernier nombre est la fin du film. */
export function filmOf(a: BossAttack): number[] {
  const hits = blows(a);
  const end = Math.round(Math.min(a.total - 40, (hits.at(-1)?.[1] ?? 1200) + 900));
  for (let fine = 50; ; fine += 10) {
    const out: number[] = [];
    for (let t = 0; t < end;) { out.push(Math.round(t)); t += hits.some(([from, to]) => t >= from - 120 && t < Math.min(to, from + 900) + 60) ? fine : fine * 3; }
    if (out.length <= FILM) return [...out, end];
  }
}
