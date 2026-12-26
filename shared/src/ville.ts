// Marcher dans un lieu : terrains de forme libre à plusieurs hauteurs, escaliers, ponts, obstacles. Aucune entrée-sortie, comme tout shared/.
// Mètres. x vers l'est, z vers le sud, y en hauteur. Angles en degrés : 0 = tourné vers le sud, 90 = vers l'est.
export type Point = readonly [number, number];
/** Un rectangle posé n'importe où et tourné, ou un contour libre. */
export type Shape = { at: Point; wide: number; deep: number; turn: number; outline?: undefined } | { outline: readonly Point[] };
/** Avec `end`, le sol est en pente : `y` à l'arrière du rectangle, `end` à l'avant. `bridge` : du vide dessous ; les autres sont pleins. */
export type Floor = Shape & { name: string; y: number; end?: number; type?: 'stairs' | 'ramp' | 'bridge'; tint: string };
export type Look = 'guilde' | 'comptoir' | 'panneau' | 'voile' | 'forge' | 'foyer' | 'enclume' | 'coffre' | 'malle' | 'echoppe' | 'etal' | 'taverne' | 'tonneau' | 'fontaine' | 'tour' | 'lanterne' | 'maison' | 'moulin' | 'puits';
export type Solid = Shape & { name: string; kind: 'box' | 'house' | 'tower' | 'tree'; look?: Look; y: number; top: number; tint?: string };
export interface Station { id: string; name: string; at: readonly [number, number, number]; text: string } // [x, z, y]
/** Un habitant : il ne fait que regarder et saluer. `turn` : vers où il est tourné au repos. */
export interface Villager { name: string; at: readonly [number, number, number]; turn: number; hello: string; wear: 'robe' | 'tablier' | 'garde' | 'cape'; color: string; hair: string; size?: number }
export interface Town {
  name: string; player: { height: number; radius: number; step: number };
  floors: Floor[]; solids: Solid[]; start: readonly [number, number, number]; stations: Station[]; people: Villager[];
  /** Pour l'œil seulement : le lit de la rivière, et les chemins (un seul point : une place ronde). */
  river: { north: Point[]; south: Point[] }; roads: { wide: number; path: Point[] }[];
}
export interface Place { x: number; z: number; y: number; floor: string }

export const NEAR = 2.6; // m : à cette distance d'une station, on peut s'en servir
export const MEET = 5; // m : autour du portail, on peut attendre les autres pour partir
const GIRTH = 0.35; // m : un habitant ne se traverse pas
const EDGE = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as const);

/** Un point donné dans le repère d'un objet tourné (x à sa gauche… z devant lui), ramené sur la carte. */
export function fromLocal([cx, cz]: Point, turn: number, x: number, z: number): Point {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  return [cx + x * c + z * s, cz - x * s + z * c];
}
export const corners = (s: Shape): readonly Point[] => s.outline
  ?? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => fromLocal(s.at, s.turn, (a * s.wide) / 2, (b * s.deep) / 2));

export function heightAt(f: Floor, x: number, z: number): number {
  if (f.end === undefined || f.outline) return f.y;
  const a = (f.turn * Math.PI) / 180;
  const ahead = (x - f.at[0]) * Math.sin(a) + (z - f.at[1]) * Math.cos(a);
  return f.y + (f.end - f.y) * Math.max(0, Math.min(1, ahead / f.deep + 0.5));
}

export function inside(ring: readonly Point[], x: number, z: number): boolean {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]; // appelé des millions de fois : pas de tableau temporaire ici
    const b = ring[j];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd;
  }
  return odd;
}

/** Une courbe douce passant par ces points (Catmull-Rom). */
export function curve(points: readonly Point[], per = 8): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const at = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3);
      out.push([at(0), at(1)]);
    }
  }
  return [...out, points.at(-1)!];
}

// Le plan est rangé par carrés de 8 m : autour d'un point, on ne regarde que ce qui s'y trouve.
const CELL = 8;
interface Near { floors: { f: Floor; ring: readonly Point[] }[]; solids: { s: Solid; ring: readonly Point[] }[]; people: Villager[] }
const maps = new WeakMap<Town, Map<string, Near>>();
const EMPTY: Near = { floors: [], solids: [], people: [] };
function around(town: Town, x: number, z: number): Near {
  let map = maps.get(town);
  if (!map) {
    map = new Map();
    const add = (ring: readonly Point[], put: (n: Near) => void) => {
      const span = (k: 0 | 1) => [Math.min, Math.max].map((f) => Math.floor(f(...ring.map((p) => p[k])) / CELL));
      const [[i, I], [j, J]] = [span(0), span(1)];
      for (let a = i; a <= I; a++) for (let b = j; b <= J; b++) {
        const key = `${a},${b}`;
        if (!map!.has(key)) map!.set(key, { floors: [], solids: [], people: [] });
        put(map!.get(key)!);
      }
    };
    for (const f of town.floors) { const ring = corners(f); add(ring, (n) => n.floors.push({ f, ring })); }
    for (const s of town.solids) { const ring = corners(s); add(ring, (n) => n.solids.push({ s, ring })); }
    for (const p of town.people) add([[p.at[0] - GIRTH, p.at[1] - GIRTH], [p.at[0] + GIRTH, p.at[1] + GIRTH]], (n) => n.people.push(p));
    maps.set(town, map);
  }
  return map.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? EMPTY;
}

/** Le sol sous ce point, pour qui est à la hauteur `y` : le plus haut qu'il puisse atteindre d'un pas. null : du vide, ou un obstacle. */
export function floorAt(town: Town, x: number, z: number, y: number): Place | null {
  const { height, step } = town.player;
  const near = around(town, x, z);
  let best: Place | null = null;
  let roof = Infinity;
  for (const { f, ring } of near.floors) {
    if (!inside(ring, x, z)) continue;
    const h = heightAt(f, x, z);
    if (h > y + step) roof = Math.min(roof, f.type === 'bridge' ? h : -Infinity); // le flanc d'une terrasse ou d'une rampe
    else if (h >= y - step && (!best || h > best.y)) best = { x, z, y: h, floor: f.name };
  }
  if (!best || roof < best.y + height) return null;
  const feet = best.y;
  if (near.solids.some(({ s, ring }) => s.top > feet + 0.01 && s.y < feet + height && inside(ring, x, z))) return null;
  return near.people.some(({ at }) => Math.abs(at[2] - feet) < height && Math.hypot(at[0] - x, at[1] - z) < GIRTH) ? null : best;
}

export const EAVES = 0.56; // part des murs dans la hauteur d'une maison ; le reste est un toit à deux pans, faîte vers l'avant
function roofAt(s: Solid, x: number, z: number): number {
  if (s.kind !== 'house' || s.outline) return s.top;
  const a = (s.turn * Math.PI) / 180;
  const aside = Math.abs((x - s.at[0]) * Math.cos(a) - (z - s.at[1]) * Math.sin(a));
  return s.top - (s.top - s.y) * (1 - EAVES) * Math.min(1, aside / (s.wide / 2));
}

/** Dans les murs ; ou plus haut, sous le toit, qui déborde. */
function under(s: Solid, ring: readonly Point[], x: number, z: number, y: number): boolean {
  if (s.outline || y < s.y + (s.top - s.y) * 0.5) return inside(ring, x, z);
  const k = s.kind === 'tower' ? 1.32 : 1.18;
  return inside(ring, s.at[0] + (x - s.at[0]) / k, s.at[1] + (z - s.at[1]) / k);
}

/** Ce point est-il dans un bâtiment ou dans la terre ? Pour que la caméra n'y entre pas. */
export function buried(town: Town, x: number, z: number, y: number): boolean {
  const near = around(town, x, z);
  return near.floors.some(({ f, ring }) => f.type !== 'bridge' && y < heightAt(f, x, z) + 0.3 && inside(ring, x, z))
    || near.solids.some(({ s, ring }) => (s.kind === 'house' || s.kind === 'tower') && y < roofAt(s, x, z) && under(s, ring, x, z, y));
}

/** Peut-il se tenir là, avec toute sa largeur ? */
export function stand(town: Town, x: number, z: number, y: number): Place | null {
  const here = floorAt(town, x, z, y);
  return here && EDGE.every(([a, b]) => floorAt(town, x + a * town.player.radius, z + b * town.player.radius, here.y)) ? here : null;
}

/** Avance de (dx, dz). Contre un mur, même de biais, il glisse le long. */
export function walkIn(town: Town, from: Place, dx: number, dz: number): Place {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
  let p = from;
  for (let i = 0; i < n; i++) {
    let next: Place | null = null;
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) { // de plus en plus de côté, et d'autant plus lentement
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      next = stand(town, p.x + ((dx * c - dz * s) * c) / n, p.z + ((dx * s + dz * c) * c) / n, p.y);
      if (next) break;
    }
    if (!next) break;
    p = next;
  }
  return p;
}

export function arrival(town: Town): Place {
  const p = stand(town, ...town.start);
  if (!p) throw new Error('on ne peut pas se tenir au point d’arrivée');
  return p;
}

/** La station à portée de main, la plus proche. */
export function stationNear(town: Town, p: Place): Station | null {
  const far = (s: Station) => (Math.abs(s.at[2] - p.y) > 1 ? Infinity : Math.hypot(s.at[0] - p.x, s.at[1] - p.z));
  const best = town.stations.reduce((a, b) => (far(b) < far(a) ? b : a));
  return far(best) <= NEAR ? best : null;
}

/** Est-il au portail, là où l'équipe se retrouve pour partir ? */
export function atGate(town: Town, x: number, z: number, y: number): boolean {
  const gate = town.stations.find((s) => s.id === 'portail');
  return Boolean(gate) && Math.hypot(gate!.at[0] - x, gate!.at[1] - z) <= MEET && Math.abs(gate!.at[2] - y) < 1.5;
}
/** Où apparaître : à l'arrivée du bourg, ou devant le portail au retour d'une chasse. Le n-ième joueur, côte à côte avec les autres. */
export function spawn(town: Town, back: boolean, n = 0): Place {
  const gate = back && town.stations.find((s) => s.id === 'portail');
  const [x, z, y] = gate ? gate.at : town.start;
  return stand(town, x + [0, 1.3, -1.3, 2.6][n % 4], z, y) ?? stand(town, x, z, y) ?? arrival(town);
}

/** Explore tout ce qui est accessible depuis `from`, par cases de `cell` m : la distance de marche de chacune (algorithme de Dijkstra). */
export function explore(town: Town, from: Place, cell = 0.5): { at: Place; metres: number }[] {
  const key = (p: Place) => `${Math.round(p.x / cell)},${Math.round(p.z / cell)},${Math.round(p.y)}`; // la hauteur distingue le dessus et le dessous d'un pont
  const best = new Map([[key(from), { at: from, metres: 0 }]]);
  const rings: { at: Place; metres: number }[][] = [[...best.values()]]; // rangées par distance : les plus proches d'abord
  for (let ring = 0; ring < rings.length; ring++) {
    for (let k = 0; k < (rings[ring]?.length ?? 0); k++) {
      const spot = rings[ring][k];
      if (best.get(key(spot.at)) !== spot) continue; // retrouvée depuis par un chemin plus court
      for (const [a, b] of EDGE) {
        const [dx, dz] = [Math.round(a) * cell, Math.round(b) * cell];
        const at = stand(town, spot.at.x + dx, spot.at.z + dz, spot.at.y);
        if (!at) continue;
        const metres = spot.metres + Math.hypot(dx, dz);
        const known = best.get(key(at));
        if (known && known.metres <= metres + 1e-6) continue;
        const found = { at, metres };
        best.set(key(at), found);
        (rings[Math.floor(metres / cell)] ??= []).push(found);
      }
    }
  }
  return [...best.values()];
}
