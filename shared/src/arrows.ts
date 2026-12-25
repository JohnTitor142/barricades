// Les flèches : elles partent d'un chasseur, filent droit en 3D et touchent des boules (les parties du monstre). PUR.
// Chaque joueur calcule les siennes ; celles des alliés ne sont que du spectacle.
import type { ArrowSheet } from './content/weapon.ts';
import { clamp, ticks } from './math.ts';
import { type Slayer, chargeLevel, nock } from './slayer.ts';

const SHOULDER = 1.5; // hauteur de départ (m)
const HAND = 0.6; // elle part à cette distance de l'épaule (m)
const FADE = 14; // au-delà de la bonne distance, elle faiblit sur autant de mètres
const DEPTH = 1.5; // un trait perforant blesse tous les 1,5 m de chair traversée

export interface Ball { x: number; y: number; h: number; r: number }
export interface Arrow {
  x: number; y: number; h: number; // h : hauteur
  dx: number; dy: number; dh: number; // direction (longueur 1)
  gone: number; // mètres depuis l'épaule
  damage: number;
  sheet: ArrowSheet;
  left: number; // touches restantes
  wait: number; // pas de nouvelle touche avant d'avoir parcouru tant de mètres
  level: number;
}

/** Les flèches de la frappe en cours. */
export function loose(s: Slayer): Arrow[] {
  const shot = nock(s);
  if (!shot) return [];
  const { sheet, damage } = shot;
  return Array.from({ length: sheet.count }, (_, i) => {
    const a = s.facing + (i - (sheet.count - 1) / 2) * sheet.fan;
    const flat = Math.cos(s.pitch);
    const [dx, dy, dh] = [Math.cos(a) * flat, Math.sin(a) * flat, Math.sin(s.pitch)];
    return { x: s.x + dx * HAND, y: s.y + dy * HAND, h: SHOULDER + dh * HAND, dx, dy, dh, // dans l'axe : elle passe par ce qu'il vise, même à la verticale
      gone: HAND, damage, sheet, left: sheet.pierce, wait: 0, level: chargeLevel(s) };
  });
}

/** Tir d'un allié, vu par ses poses : elles arrivent espacées et peuvent sauter la frappe entière. Part une fois par tir, même en retard. */
export function relay(s: Slayer, done: boolean): { arrows: Arrow[]; done: boolean } {
  const m = s.action === 'attack' && s.move ? s.weapon.moves[s.move] : null;
  const begin = m ? ticks(m.windup) : 0;
  if (!m?.arrows || s.t <= begin) return { arrows: [], done: false }; // pas encore lâché : le prochain tir comptera
  return { arrows: done ? [] : loose({ ...s, t: begin + 1 }), done: true };
}

/** Ce que vaut une flèche après tant de mètres. */
export function arrowPower(sheet: ArrowSheet, metres: number): number {
  const [from, to] = sheet.best;
  if (metres < from) return sheet.near;
  return sheet.sweet + (sheet.far - sheet.sweet) * clamp((metres - to) / FADE, 0, 1);
}
/** Le bord visé est trop loin : la flèche s'évanouira avant. */
export const outOfRange = (sheet: ArrowSheet, metres: number): boolean => metres > sheet.range;
export const sweetSpot = (sheet: ArrowSheet, metres: number): boolean => metres >= sheet.best[0] && metres <= sheet.best[1];

/** Première boule sur ce trajet : son rang et la distance d'entrée, ou null. */
export function firstBall(from: { x: number; y: number; h: number }, way: { dx: number; dy: number; dh: number }, reach: number, balls: Ball[]): { i: number; at: number } | null {
  let best: { i: number; at: number } | null = null;
  balls.forEach((b, i) => {
    const [x, y, h] = [b.x - from.x, b.y - from.y, b.h - from.h];
    const along = x * way.dx + y * way.dy + h * way.dh;
    const miss = x * x + y * y + h * h - along * along; // carré de la distance entre la ligne et le centre
    if (miss > b.r * b.r) return;
    const half = Math.sqrt(b.r * b.r - miss);
    if (along + half < 0) return; // derrière
    const at = Math.max(0, along - half);
    if (at <= reach && (!best || at < best.at)) best = { i, at };
  });
  return best;
}

/** Avance d'un pas. Rend les boules touchées, et si elle est finie (plantée, au sol ou trop loin). */
export function flyArrow(a: Arrow, ms: number, balls: Ball[]): { struck: { i: number; damage: number; gone: number; x: number; y: number; h: number }[]; over: boolean } {
  let reach = Math.min((a.sheet.speed * ms) / 1000, a.sheet.range - a.gone); // jamais plus loin que sa portée
  const struck = [];
  const go = (d: number) => { a.x += a.dx * d; a.y += a.dy * d; a.h += a.dh * d; a.gone += d; reach -= d; };
  while (a.left > 0) {
    if (a.gone < a.wait) go(Math.min(reach, a.wait - a.gone));
    const hit = reach > 1e-9 || a.gone >= a.wait ? firstBall(a, a, reach, balls) : null;
    if (!hit || a.gone < a.wait - 1e-9) break;
    go(hit.at);
    a.left--;
    a.wait = a.gone + DEPTH;
    struck.push({ i: hit.i, damage: Math.max(1, Math.round(a.damage * arrowPower(a.sheet, a.gone))), gone: a.gone, x: a.x, y: a.y, h: a.h });
  }
  if (a.left > 0) go(Math.max(0, reach));
  return { struck, over: a.left <= 0 || a.h <= 0 || a.gone >= a.sheet.range - 1e-9 };
}
