// Marcher dans un lieu : sols à plusieurs hauteurs, escaliers, ponts et obstacles. Aucune entrée-sortie, comme tout shared/.
type Point = readonly [number, number];
export interface Floor { name: string; x: number; z: number; X: number; Z: number; y: number; type?: 'stairs' | 'ramp' | 'bridge'; axis?: 'x' | 'z'; end?: number; tint: string } // y au bord le plus petit, end au plus grand
export type Look = 'guilde' | 'comptoir' | 'panneau' | 'voile' | 'forge' | 'foyer' | 'enclume' | 'coffre' | 'malle' | 'echoppe' | 'etal' | 'taverne' | 'tonneau' | 'fontaine' | 'tour' | 'lanterne';
interface Common { name: string; kind: 'box' | 'house' | 'tower' | 'tree' | 'water'; look?: Look; y: number; top: number; facing?: 'N' | 'E' | 'S' | 'W'; tint?: string }
export type Solid = Common & ({ x: number; z: number; X: number; Z: number; outline?: undefined } | { outline: readonly Point[] });
export interface Station { id: string; name: string; at: readonly [number, number, number]; text: string } // [x, z, y]
export interface Town {
  version: 1; name: string; player: { height: number; radius: number; step: number };
  floors: Floor[]; solids: Solid[]; spots: [string, number, number, number][]; stations: Station[];
}
export interface Place { x: number; z: number; y: number; floor: string }

export const NEAR = 2.6; // m : à cette distance d'une station, on peut s'en servir
const EDGE = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as const);

export const heightAt = (f: Floor, x: number, z: number): number =>
  f.axis ? f.y + (f.end! - f.y) * (f.axis === 'x' ? (x - f.x) / (f.X - f.x) : (z - f.z) / (f.Z - f.z)) : f.y;

/** Les coins d'un obstacle : rectangle ou contour libre. */
export const corners = (s: Solid): readonly Point[] => s.outline ?? [[s.x, s.z], [s.X, s.z], [s.X, s.Z], [s.x, s.Z]];

function inside(ring: readonly Point[], x: number, z: number): boolean {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[ax, az], [bx, bz]] = [ring[i], ring[j]];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
  }
  return odd;
}

/** Le sol sous ce point, pour qui est à la hauteur `y` : le plus haut qu'il puisse atteindre d'un pas. null : du vide, ou un obstacle. */
export function floorAt(town: Town, x: number, z: number, y: number): Place | null {
  const { height, step } = town.player;
  let best: Place | null = null;
  for (const f of town.floors) {
    if (x < f.x || x > f.X || z < f.z || z > f.Z) continue;
    const h = heightAt(f, x, z);
    if (Math.abs(h - y) <= step && (!best || h > best.y)) best = { x, z, y: h, floor: f.name };
  }
  if (!best) return null;
  for (const s of town.solids) {
    if (s.top <= best.y + 0.01 || s.y >= best.y + height) continue; // plus bas que ses pieds, ou plus haut que sa tête
    if (s.outline ? inside(s.outline, x, z) : x > s.x && x < s.X && z > s.z && z < s.Z) return null;
  }
  return best;
}

/** Peut-il se tenir là, avec toute sa largeur ? */
export function stand(town: Town, x: number, z: number, y: number): Place | null {
  const here = floorAt(town, x, z, y);
  return here && EDGE.every(([a, b]) => floorAt(town, x + a * town.player.radius, z + b * town.player.radius, here.y)) ? here : null;
}

/** Avance de (dx, dz). Contre un mur, il glisse le long. */
export function walkIn(town: Town, from: Place, dx: number, dz: number): Place {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
  let p = from;
  for (let i = 0; i < n; i++) {
    if (dx) p = stand(town, p.x + dx / n, p.z, p.y) ?? p;
    if (dz) p = stand(town, p.x, p.z + dz / n, p.y) ?? p;
  }
  return p;
}

export function arrival(town: Town): Place {
  const [name, x, z, y] = town.spots[0];
  const p = stand(town, x, z, y);
  if (!p) throw new Error(`on ne peut pas se tenir à « ${name} »`);
  return p;
}

/** La station à portée de main, la plus proche. */
export function stationNear(town: Town, p: Place): Station | null {
  const far = (s: Station) => (Math.abs(s.at[2] - p.y) > 1 ? Infinity : Math.hypot(s.at[0] - p.x, s.at[1] - p.z));
  const best = town.stations.reduce((a, b) => (far(b) < far(a) ? b : a));
  return far(best) <= NEAR ? best : null;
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
