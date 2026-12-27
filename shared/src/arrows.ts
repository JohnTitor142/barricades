// Les flèches : elles partent d'un chasseur, filent droit en 3D et touchent des boules (les parties du monstre). PUR.
// Chaque joueur calcule les siennes ; celles des alliés ne sont que du spectacle.
import { COATS, type Coat, coatPower, coated, fromQuiver } from './content/coats.ts';
import { ELEMENT_DRAW } from './content/elements.ts';
import type { ArrowSheet } from './content/weapon.ts';
import { clamp, ticks } from './math.ts';
import { type Slayer, chargeLevel, nock } from './slayer.ts';

const SHOULDER = 1.5; // hauteur de départ (m)
const HAND = 0.6; // elle part à cette distance de l'épaule (m)
const FADE = 14; // au-delà de la bonne distance, elle faiblit sur autant de mètres
const DEPTH = 1.5; // un trait perforant blesse tous les 1,5 m de chair traversée

const GERB = { wide: 1.3, up: 0.3, speed: 0.6 }; // vers une balise : largeur de la gerbe et montée (radians), et vitesse, pour qu'on voie la courbe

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
  coat: Coat;
  dose: number; // altération que dépose chaque touche
  deep: number; // trait de baliste : il laboure, lentement, jusqu'à avoir parcouru tant de mètres
  seeks: boolean; // une balise l'attend : elle part en gerbe, puis courbe sa course
}

/** Les flèches de la frappe en cours. */
export function loose(s: Slayer, seeks = false): Arrow[] {
  const shot = nock(s);
  if (!shot) return [];
  const plain = shot.sheet;
  if (seeks && (plain.marks || plain.bore)) seeks = false; // la balise elle-même va tout droit, le trait de baliste aussi
  const coat = s.quiver && fromQuiver(plain) ? s.quiver.coat : 'simple';
  const sheet = coated(plain, coat);
  const damage = shot.damage * coatPower(plain, coat);
  const level = chargeLevel(s);
  const dose = ((COATS[coat].dose ?? 0) * ELEMENT_DRAW[level]) / (plain.count * plain.pierce);
  return Array.from({ length: sheet.count }, (_, i) => {
    const off = i - (sheet.count - 1) / 2;
    const a = s.facing + (seeks ? GERB.wide * (sheet.count > 1 ? off / (sheet.count - 1) : 0.25) : off * sheet.fan);
    const pitch = s.pitch + (seeks ? GERB.up : 0);
    const flat = Math.cos(pitch);
    const [dx, dy, dh] = [Math.cos(a) * flat, Math.sin(a) * flat, Math.sin(pitch)];
    return { x: s.x + dx * HAND, y: s.y + dy * HAND, h: SHOULDER + dh * HAND, dx, dy, dh, // dans l'axe : elle passe par ce qu'il vise, même à la verticale
      gone: HAND, damage, sheet, left: sheet.pierce, wait: 0, level, coat, dose, deep: 0, seeks };
  });
}

/** Tir d'un allié, vu par ses poses : elles arrivent espacées et peuvent sauter la frappe entière. Part une fois par tir, même en retard. */
export function relay(s: Slayer, done: boolean, seeks = false): { arrows: Arrow[]; done: boolean } {
  const m = s.action === 'attack' && s.move ? s.weapon.moves[s.move] : null;
  const begin = m ? ticks(m.windup) : 0;
  if (!m?.arrows || s.t <= begin) return { arrows: [], done: false }; // pas encore lâché : le prochain tir comptera
  return { arrows: done ? [] : loose({ ...s, t: begin + 1 }, seeks), done: true };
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

/** Une flèche-balise plantée : où, et ce qu'elle a accumulé. ox, oy, oh : sa place sur la boule, dans le repère du monstre (longueur 1). */
export interface Beacon { part: string; disc: number; ox: number; oy: number; oh: number; left: number; stored: number; base: number; sheet: ArrowSheet }

/** Elle vient de se planter à (x, y, h) dans cette boule. facing : cap du monstre. */
export function plant(a: Arrow, part: string, disc: number, at: { x: number; y: number; h: number }, b: Ball, facing: number): Beacon {
  const [x, y, h] = [at.x - b.x, at.y - b.y, at.h - b.h];
  const l = Math.hypot(x, y, h) || 1;
  const [c, s] = [Math.cos(facing), Math.sin(facing)];
  return { part, disc, ox: (x * c + y * s) / l, oy: (y * c - x * s) / l, oh: h / l, left: a.sheet.marks!.ms, stored: 0, base: a.damage, sheet: a.sheet };
}
/** Où elle est, le monstre ayant bougé. */
export function beaconAt(m: Beacon, b: Ball, facing: number): { x: number; y: number; h: number } {
  const [c, s] = [Math.cos(facing), Math.sin(facing)];
  return { x: b.x + (m.ox * c - m.oy * s) * b.r, y: b.y + (m.ox * s + m.oy * c) * b.r, h: b.h + m.oh * b.r };
}
/** Une flèche du même archer touche pendant qu'elle est plantée. */
export function charge(m: Beacon, damage: number): void {
  const { share, cap } = m.sheet.marks!;
  m.stored = Math.min(cap * m.base, m.stored + share * damage);
}
export const brimming = (m: Beacon): number => m.stored / (m.sheet.marks!.cap * m.base);
/** Le temps passe. Rend les dégâts de l'éclat quand elle éclate, sinon null. */
export function burn(m: Beacon, ms: number): number | null {
  m.left -= ms;
  return m.left <= 0 || brimming(m) >= 1 ? Math.round(m.base + m.stored) : null;
}

/** Elle tourne vers la balise : doucement de loin, puis juste assez pour ne pas la manquer. */
export function seek(a: Arrow, to: { x: number; y: number; h: number }, ms: number): void {
  const [x, y, h] = [to.x - a.x, to.y - a.y, to.h - a.h];
  const l = Math.hypot(x, y, h);
  if (l < 1e-6) return;
  const step = (a.sheet.speed * GERB.speed * ms) / 1000;
  const k = Math.min(1, (2.5 * step) / l);
  const [dx, dy, dh] = [a.dx + (x / l - a.dx) * k, a.dy + (y / l - a.dy) * k, a.dh + (h / l - a.dh) * k];
  const n = Math.hypot(dx, dy, dh) || 1;
  Object.assign(a, { dx: dx / n, dy: dy / n, dh: dh / n });
}

const BULK = 0.4; // demi-épaisseur du trait de baliste (m)
/** Le trait de baliste : une flèche jusqu'au monstre, puis une charrue. Plus la chair est longue sur son trajet, plus il blesse. */
function plough(a: Arrow, ms: number, balls: Ball[]): Flight {
  const { slow, every } = a.sheet.bore!;
  const { range, speed } = a.sheet;
  const fat = balls.map((b) => ({ ...b, r: b.r + BULK }));
  const struck: Flight['struck'] = [];
  let left = ms / 1000;
  while (left > 1e-9 && a.gone < range && a.h > 0) {
    let [i, best] = [-1, 1];
    fat.forEach((b, k) => { const near = Math.hypot(b.x - a.x, b.y - a.y, b.h - a.h) / b.r; if (near < best) [i, best] = [k, near]; });
    if (i >= 0) {
      a.deep = a.gone + 1.2; // un creux entre deux parties ne le relance pas
      if (a.gone >= a.wait) { a.wait = a.gone + every; struck.push({ i, damage: Math.max(1, Math.round(a.damage)), gone: a.gone, x: a.x, y: a.y, h: a.h, fills: false }); }
    }
    const v = a.gone < a.deep ? slow : speed;
    const ahead = v === slow ? 0.1 : (firstBall(a, a, v * left, fat)?.at ?? Infinity) + 1e-3;
    const d = Math.min(ahead, v * left, range - a.gone);
    a.x += a.dx * d; a.y += a.dy * d; a.h += a.dh * d; a.gone += d;
    left -= d / v;
  }
  return { struck, over: a.h <= 0 || a.gone >= range - 1e-9 };
}

export interface Flight { struck: { i: number; damage: number; gone: number; x: number; y: number; h: number; fills: boolean }[]; over: boolean } // fills : cette touche remplit les barres (celles qu'ajoute l'enduit perforant, non)
/** Avance d'un pas. Rend les boules touchées, et si elle est finie (plantée, au sol ou trop loin). */
export function flyArrow(a: Arrow, ms: number, balls: Ball[]): Flight {
  if (a.sheet.bore) return plough(a, ms, balls);
  let reach = Math.min((a.sheet.speed * (a.seeks ? GERB.speed : 1) * ms) / 1000, a.sheet.range - a.gone); // jamais plus loin que sa portée
  const struck = [];
  const go = (d: number) => { a.x += a.dx * d; a.y += a.dy * d; a.h += a.dh * d; a.gone += d; reach -= d; };
  while (a.left > 0) {
    if (a.gone < a.wait) go(Math.min(reach, a.wait - a.gone));
    const hit = reach > 1e-9 || a.gone >= a.wait ? firstBall(a, a, reach, balls) : null;
    if (!hit || a.gone < a.wait - 1e-9) break;
    go(hit.at);
    a.left--;
    a.wait = a.gone + DEPTH;
    a.seeks = false; // si elle traverse, elle file tout droit au lieu de tourner autour de la balise
    struck.push({ i: hit.i, damage: Math.max(1, Math.round(a.damage * arrowPower(a.sheet, a.gone))), gone: a.gone, x: a.x, y: a.y, h: a.h, fills: a.left >= (COATS[a.coat].pierce ?? 0) });
  }
  if (a.left > 0) go(Math.max(0, reach));
  return { struck, over: a.left <= 0 || a.h <= 0 || a.gone >= a.sheet.range - 1e-9 };
}
