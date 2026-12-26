// Le bourg en volumes simples, d'après shared/src/content/bourg.ts. Rien ici ne bloque le passage : seules les règles le font.
// Tout est fondu en un maillage par carré de 32 m, la couleur dans les sommets : peu de dessins, et un quartier hors champ n'en coûte aucun.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EAVES, type Floor, type Point, type Solid, type Town, corners, curve, floorAt, heightAt, inside } from '../../../shared/src/ville.ts';
import { toon } from '../maquette3d/scene.ts';

const [WOOD, DARK, STONE, IRON, CREAM, GLOW, EMBER] = [0x7a5638, 0x4a3222, 0x8d8272, 0x4a4a55, 0xe8d9b5, 0xffc46b, 0xff7a2c];
const ROOFS: Record<string, number> = { guilde: 0xa23b32, forge: 0x55606e, coffre: 0x4f6b8a, echoppe: 0x3f8a72, taverne: 0xb0752f, moulin: 0x8a5a3a, tour: 0x4f5a78 };
const TILES = [0x9a5442, 0x7d4c40, 0x8a6a48, 0x6b5a50, 0x59606a, 0xa8694a]; // toits des maisons
const WATER = 0x3f7f8e;
const SHINE = new Set([GLOW, EMBER, 0x5ad0ff]);

export function buildTown(scene: THREE.Scene, town: Town): void {
  const heaps = new Map<string, THREE.BufferGeometry[]>();
  let flat = false; // sol, herbe, campagne : pas d'ombre portée à calculer
  const paint = new THREE.Color();
  const heart = new THREE.Vector3();
  const pose = new THREE.Matrix4(); // où se trouve l'objet en cours : tout se dessine dans son repère, façade vers +z
  const face = (x: number, z: number, turn: number) => pose.makeRotationY((turn * Math.PI) / 180).setPosition(x, 0, z);
  const put = (geometry: THREE.BufferGeometry, color: number): void => {
    const plain = (geometry.index ? geometry.toNonIndexed() : geometry).applyMatrix4(pose);
    plain.deleteAttribute('uv');
    plain.computeVertexNormals(); // des facettes franches, comme les personnages
    const n = plain.getAttribute('position').count;
    const tint = new Float32Array(n * 3);
    paint.set(color);
    for (let i = 0; i < n; i++) paint.toArray(tint, i * 3);
    plain.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    plain.computeBoundingBox();
    plain.boundingBox!.getCenter(heart);
    const key = `${SHINE.has(color) ? `lueur${color}` : flat ? 'sol' : 'relief'}:${Math.floor(heart.x / 32)},${Math.floor(heart.z / 32)}`;
    if (!heaps.has(key)) heaps.set(key, []);
    heaps.get(key)!.push(plain);
  };
  /** Une boîte, d'un coin à l'autre. */
  const box = (x: number, y: number, z: number, X: number, Y: number, Z: number, color: number) =>
    put(new THREE.BoxGeometry(X - x, Y - y, Z - z).translate((x + X) / 2, (y + Y) / 2, (z + Z) / 2), color);
  const prism = (ring: readonly (readonly [number, number])[], y: number, top: number, color: number) =>
    put(new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: top - y, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), color);

  const tone = (color: number, k: number) => new THREE.Color(color).multiplyScalar(k).getHex();
  const pick = (x: number, z: number) => Math.abs(Math.round(x * 71 + z * 137)); // le même « hasard » pour tous
  const free = (x: number, z: number) => !town.solids.some((s) => inside(corners(s), x, z)) && floorAt(town, x, z, 0)?.y === 0;

  flat = true;
  drawLand();
  pose.identity();
  for (const { wide, path } of town.roads) road(wide, path);
  grass();
  flat = false;
  for (const f of town.floors) drawFloor(f);
  borders();
  for (const s of town.solids) {
    if (s.outline) pose.identity(); else face(s.at[0], s.at[1], s.turn);
    drawSolid(s);
  }

  /** La campagne autour, coupée par la rivière, et l'eau en contrebas. */
  function drawLand(): void {
    const { north, south } = town.river;
    prism([...north, [210, -210], [-210, -210]], -2, -0.2, 0x4d5a3a);
    prism([...south, [210, 210], [-210, 210]], -2, -0.2, 0x4d5a3a);
    box(-210, -1.2, -60, 210, -0.75, 60, WATER);
    for (let i = 3; i < north.length - 3; i++) { // reflets, dans le sens du courant
      const [a, b] = [north[i], south[i]];
      const k = 0.2 + 0.6 * ((pick(...a) % 100) / 100);
      const [x, z] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      face(x, z, (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI);
      box(-1.6, -0.74, -0.1, 1.6, -0.7, 0.1, 0x6fb6c2);
    }
    pose.identity();
    for (let i = 0; i < 90; i++) { // des bois au-delà des limites
      const a = i * 2.399;
      const r = 84 + (pick(i, 3) % 90);
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 0.95];
      if (inside([...north, ...[...south].reverse()], x, z)) continue;
      tree(x, z, -0.2, 8 + (pick(i, 7) % 6));
    }
  }

  function drawFloor(f: Floor): void {
    flat = Boolean(f.outline) && f.y < 1;
    drawGround(f);
    flat = false;
  }
  function drawGround(f: Floor): void {
    const color = parseInt(f.tint, 16);
    if (f.outline) {
      pose.identity();
      prism(f.outline, -1.4, f.y, color);
      if (f.y < 1) return;
      const xs = f.outline.map((p) => p[0]);
      const zs = f.outline.map((p) => p[1]);
      for (let x = Math.min(...xs); x < Math.max(...xs); x += 2) for (let z = Math.min(...zs); z < Math.max(...zs); z += 2) slabAt(x, z, f.y, color, (a, b) => inside(f.outline, a, b));
      return;
    }
    face(f.at[0], f.at[1], f.turn);
    const [w, d] = [f.wide / 2, f.deep / 2];
    const end = f.end ?? f.y;
    if (f.type === 'stairs') {
      const steps = Math.round(Math.abs(end - f.y) / 0.25);
      for (let i = 0; i < steps; i++) box(-w, -1, -d + (i / steps) * f.deep, w, f.y + ((end - f.y) * (i + (end < f.y ? 0 : 1))) / steps, -d + ((i + 1) / steps) * f.deep, i % 2 ? color : tone(color, 0.86));
      return;
    }
    const slab = new THREE.BoxGeometry(f.wide, 1, f.deep);
    const at = slab.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const top = at.getZ(i) > 0 ? end : f.y;
      at.setY(i, at.getY(i) > 0 ? top + 0.01 : f.type === 'bridge' ? f.y - 0.35 : -1);
    }
    put(slab, color);
    for (let z = -d + 0.5; z < d; z += 1) { // planches, ou rangées de pierres
      const y = f.y + (end - f.y) * ((z + d) / f.deep);
      put(new THREE.PlaneGeometry(f.wide, 0.12).rotateX(-Math.PI / 2 + Math.atan2(f.y - end, f.deep)).translate(0, y + 0.03, z), tone(color, 0.8));
    }
    if (f.type === 'bridge') for (const z of f.name === 'Ponton' ? [-2.4, 0] : [-3, 3]) box(-w + 0.1, -2, z - 0.4, w - 0.1, f.y - 0.3, z + 0.4, tone(color, 0.75)); // piles dans l'eau
  }

  /** Une dalle sur deux ou trois d'un autre ton : sur un sol uni on ne sent pas sa vitesse. */
  function slabAt(x: number, z: number, y: number, color: number, ok: (x: number, z: number) => boolean): void {
    const n = pick(x, z) % 7;
    if (n > 2 || ![[0, 0], [1.8, 0], [0, 1.8], [1.8, 1.8]].every(([a, b]) => ok(x + a, z + b))) return;
    put(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2).translate(x + 0.9, y + 0.05, z + 0.9), tone(color, [0.9, 1.1, 0.95][n]));
  }

  /** Un chemin de terre battue, en courbe ; un seul point : une place pavée. */
  function road(wide: number, path: Point[]): void {
    const square = path.length === 1;
    const color = square ? 0x7d7160 : 0x7a6a52;
    const points = square ? path : curve(path, 6);
    const half = wide / 2;
    const y = square ? 0.03 : 0.02;
    points.forEach(([x, z], i) => {
      if (square || i % 3 === 0) put(new THREE.CircleGeometry(half * (square ? 1 : 0.96 + (pick(x, z) % 12) / 100), square ? 24 : 8).rotateX(-Math.PI / 2).translate(x, y, z), color);
      const next = points[i + 1];
      if (!next) return;
      const [dx, dz] = [next[0] - x, next[1] - z];
      put(new THREE.PlaneGeometry(wide * 0.96, Math.hypot(dx, dz)).rotateX(-Math.PI / 2).rotateY(Math.atan2(dx, dz)).translate(x + dx / 2, y, z + dz / 2), color);
      if (i % 2) { const s = ((pick(z, x) % 10) / 10 - 0.5) * half; put(new THREE.PlaneGeometry(0.9, 0.7).rotateX(-Math.PI / 2).translate(x + s, 0.045, z - s), tone(color, i % 4 === 1 ? 0.88 : 1.12)); }
    });
    if (square) for (let x = path[0][0] - half; x < path[0][0] + half; x += 2) for (let z = path[0][1] - half; z < path[0][1] + half; z += 2) slabAt(x, z, 0, color, (a, b) => Math.hypot(a - path[0][0], b - path[0][1]) < half);
  }

  /** Ce qui marque les limites que les règles imposent déjà : murets, garde-corps, et au bord de l'eau, pierres et roseaux. */
  function borders(): void {
    const water = [...town.river.north, ...[...town.river.south].reverse()];
    for (const f of town.floors) {
      if (f.name === 'Ponton') continue;
      const ring = corners(f);
      const wood = f.tint === '7a5638';
      ring.forEach(([x, z], k) => {
        const [X, Z] = ring[(k + 1) % ring.length];
        const long = Math.hypot(X - x, Z - z);
        let [ox, oz] = [(Z - z) / long, (x - X) / long]; // vers l'extérieur
        if (inside(ring, (x + X) / 2 + ox * 0.05, (z + Z) / 2 + oz * 0.05)) [ox, oz] = [-ox, -oz];
        const n = Math.max(1, Math.round(long));
        for (let i = 0; i < n; i++) {
          const [mx, mz] = [x + ((i + 0.5) / n) * (X - x), z + ((i + 0.5) / n) * (Z - z)];
          const y = heightAt(f, mx, mz);
          const [bx, bz] = [mx + ox * 0.3, mz + oz * 0.3];
          if (town.floors.some((g) => g !== f && inside(corners(g), bx, bz) && heightAt(g, bx, bz) > y - town.player.step)) continue; // ça continue, ou c'est le pied d'un mur
          pose.makeRotationY(Math.atan2(X - x, Z - z)).setPosition(mx + ox * 0.15, y, mz + oz * 0.15);
          const piece = long / n / 2 + 0.03;
          if (y < 0.1 && f.outline && inside(water, mx + ox, mz + oz)) { // la berge
            const r = pick(mx, mz) % 5;
            if (r < 2) put(new THREE.DodecahedronGeometry(0.35 + r * 0.15).scale(1.2, 0.7, 1), 0x7a7568);
            else if (r === 2) for (const s of [-0.3, 0, 0.35]) box(s, -0.8, s, s + 0.08, 1 + s, s + 0.08, 0x6f8a4a);
          } else if (f.outline && f.y < 1) { // la haie du bourg
            box(-0.35, -0.3, -piece, 0.35, 1.1 + (pick(mx, mz) % 3) * 0.15, piece, pick(mz, mx) % 2 ? 0x46603a : 0x3f5835);
          } else box(-0.2, wood ? -0.1 : -0.4, -piece, 0.2, wood ? 0.9 : 1.05, piece, wood ? DARK : i % 4 === 0 ? 0x7a7166 : 0x6d655b);
        }
      });
    }
  }

  function grass(): void {
    for (let i = 0; i < 420; i++) { // touffes d'herbe et fleurs, hors des chemins
      const [x, z] = [((pick(i, 11) % 1300) / 10) - 65, ((pick(i * 3, 29) % 1160) / 10) - 58];
      if (!free(x, z) || town.roads.some(({ wide, path }) => (path.length > 1 ? curve(path, 6) : path).some(([a, b]) => Math.hypot(a - x, b - z) < wide / 2 + 0.8))) continue;
      if (i % 4) for (const s of [-0.16, 0.05, 0.22]) box(x + s, 0, z + s * 0.6, x + s + 0.09, 0.32 + s * 0.5, z + s * 0.6 + 0.09, 0x6f8450);
      else for (const [a, b] of [[0, 0], [0.4, 0.25], [-0.3, 0.35]]) box(x + a, 0, z + b, x + a + 0.16, 0.38, z + b + 0.16, [0xd8b04a, 0xc46a5a, 0xd8d2e4][pick(z, i) % 3]);
    }
  }

  function tree(x: number, z: number, y: number, tall: number): void {
    put(new THREE.CylinderGeometry(0.25, 0.4, 2.4, 6).translate(x, y + 1.2, z), DARK);
    for (const [k, r, green] of [[0.24, 2.3, 0x3f5a3c], [0.46, 1.8, 0x4a6845], [0.68, 1.2, 0x58784f]]) put(new THREE.ConeGeometry(r, tall * 0.42, 7).translate(x, y + tall * (k + 0.14), z), green);
  }

  function drawSolid(s: Solid): void {
    const color = s.tint ? parseInt(s.tint, 16) : STONE;
    const ring: readonly Point[] = s.outline ?? [[-s.wide / 2, -s.deep / 2], [s.wide / 2, s.deep / 2]];
    const [x, X] = [Math.min(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[0]))];
    const [z, Z] = [Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[1]))];
    const [cx, cz] = [(x + X) / 2, (z + Z) / 2];
    if (s.kind === 'tree') return tree(cx, cz, s.y, s.top - s.y);
    if (s.kind === 'house') return house(s, x, z, X, Z, color);
    if (s.kind === 'tower') {
      const eaves = s.top - 6;
      box(x, s.y - 0.5, z, X, eaves, Z, color);
      box(x - 0.5, eaves - 1.6, z - 0.5, X + 0.5, eaves - 0.2, Z + 0.5, WOOD);
      put(new THREE.ConeGeometry((X - x) * 0.92, 6, 4).rotateY(Math.PI / 4).translate(cx, eaves + 3, cz), ROOFS.tour);
      for (const y of [4.4]) box(cx - 0.4, s.y + y, Z, cx + 0.4, s.y + y + 1.5, Z + 0.08, GLOW);
      box(cx - 0.9, s.y, Z - 0.1, cx + 0.9, s.y + 3.1, Z + 0.12, DARK);
      return;
    }
    if (s.outline) prism(s.outline, s.y - 0.3, s.top, color);
    const y = s.y;
    switch (s.look) {
      case 'fontaine':
        prism(ring.map(([a, b]) => [cx + (a - cx) * 0.8, cz + (b - cz) * 0.8] as const), y, s.top + 0.04, 0x4b8f9c);
        put(new THREE.CylinderGeometry(0.35, 0.5, 2.6, 6).translate(cx, y + 1.3, cz), STONE);
        put(new THREE.CylinderGeometry(1.1, 0.4, 0.5, 8).translate(cx, y + 2.6, cz), STONE);
        put(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 8).translate(cx, y + 2.86, cz), 0x6fb6c2);
        return;
      case 'puits':
        prism(ring.map(([a, b]) => [cx + (a - cx) * 0.7, cz + (b - cz) * 0.7] as const), y, s.top + 0.03, 0x24343c);
        for (const a of [-1.3, 1.1]) box(cx + a, y, cz - 0.1, cx + a + 0.2, y + 3.2, cz + 0.1, DARK);
        box(cx - 1.2, y + 2.3, cz - 0.08, cx + 1.2, y + 2.46, cz + 0.08, WOOD);
        put(new THREE.ConeGeometry(2.1, 1.3, 4).rotateY(Math.PI / 4).translate(cx, y + 3.8, cz), TILES[0]);
        return;
      case 'lanterne':
        box(cx - 0.1, y, cz - 0.1, cx + 0.1, y + 2.8, cz + 0.1, DARK);
        box(cx - 0.25, y + 2.8, cz - 0.25, cx + 0.25, y + 3.4, cz + 0.25, GLOW);
        box(cx - 0.35, y + 3.4, cz - 0.35, cx + 0.35, y + 3.6, cz + 0.35, DARK);
        return;
      case 'panneau':
        for (const a of [x, X - 0.3]) box(a, y, z, a + 0.3, s.top, Z, DARK);
        box(x, y + 1, z + 0.1, X, y + 3.1, Z - 0.05, WOOD);
        put(new THREE.BoxGeometry(X - x + 0.8, 0.2, 1.2).translate(cx, s.top, cz), ROOFS.guilde);
        for (const [a, b, h] of [[0.5, 1.4, 1.1], [1.5, 1.9, 0.8], [2.4, 1.3, 1.3], [3.1, 2, 0.7]]) box(x + a, y + b, Z - 0.05, x + a + 0.6, y + b + h, Z + 0.02, CREAM);
        return;
      case 'voile': return box(x, y, z, X, s.top, Z, 0x5ad0ff);
      case 'comptoir':
        box(x, y, z, X, s.top - 0.15, Z, color);
        box(x - 0.2, s.top - 0.15, z - 0.2, X + 0.2, s.top, Z + 0.2, DARK);
        for (const [a, w] of [[-3, 0.9], [-0.5, 1.1], [2.2, 0.8]]) box(cx + a, s.top, cz - 0.3, cx + a + w, s.top + 0.06, cz + 0.3, CREAM); // contrats
        awning(x - 1.4, s.y + 3.4, z - 2.6, X + 1.4, s.y + 3.9, Z + 1, ROOFS.guilde);
        return;
      case 'foyer':
        box(x, y, z, X, s.top, Z, color);
        box(x + 0.3, s.top, z + 0.3, X - 0.3, s.top + 0.25, Z - 0.3, EMBER);
        box(x, y + 3.2, z, X, y + 7, Z, 0x5a5048);
        return;
      case 'enclume':
        box(cx - 0.3, y, cz - 0.25, cx + 0.3, y + 0.7, cz + 0.25, DARK);
        box(x, y + 0.7, z + 0.1, X, s.top, Z - 0.1, IRON);
        return;
      case 'malle':
        box(x, y, z, X, y + 0.9, Z, color);
        box(x - 0.05, y + 0.9, z - 0.05, X + 0.05, s.top, Z + 0.05, DARK);
        for (const a of [x + 0.3, X - 0.5]) box(a, y, z - 0.08, a + 0.2, s.top + 0.03, Z + 0.08, 0xc9a568);
        return;
      case 'etal':
        box(x, y, z, X, s.top, Z, color);
        [0xd8382e, 0xf0a92c, 0x5ad0ff, 0x7fbf5a, 0xc08cf5].forEach((hue, i) => put(new THREE.CylinderGeometry(0.12, 0.28, 0.7, 7).translate(x + 0.7 + i * 1.1, s.top + 0.35, cz), hue)); // fioles
        for (const a of [x, X - 0.2]) box(a, y, Z - 0.2, a + 0.2, y + 3.2, Z, DARK);
        awning(x - 0.4, y + 3.2, z - 1, X + 0.4, y + 4, Z + 0.6, ROOFS.echoppe);
        return;
      case 'tonneau': return put(new THREE.CylinderGeometry(0.6, 0.6, 1.5, 9).translate(cx, y + 0.75, cz), color);
    }
    if (!s.outline) box(x, s.kind === 'box' && y > 5 ? y : y - 0.05, z, X, s.top, Z, color);
  }

  /** Une toile rayée. */
  function awning(x: number, y: number, z: number, X: number, Y: number, Z: number, color: number): void {
    const n = Math.round((X - x) / 0.9);
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n];
      box(x + a * (X - x), y, z, x + b * (X - x), y + (Y - y) / 2, Z, i % 2 ? CREAM : color);
    }
  }

  /** Façade vers +z. Ouvertures à la taille des chasseurs (2,44 m). */
  function house(s: Solid, x: number, z: number, X: number, Z: number, color: number): void {
    const [wx, wz] = s.outline ? [0, 0] : s.at;
    const luck = pick(wx, wz);
    const home = s.look === 'maison';
    const eaves = s.y + (s.top - s.y) * EAVES;
    const [half, long] = [(X - x) / 2, Z - z];
    box(x, s.y - 0.1, z, X, eaves, Z, color);
    box(x - 0.12, s.y - 0.1, z - 0.12, X + 0.12, s.y + 0.8, Z + 0.12, 0x5a5048); // soubassement de pierre
    for (const a of [x, X]) for (const b of [z, Z]) box(a - 0.18, s.y, b - 0.18, a + 0.18, eaves, b + 0.18, DARK); // poteaux d'angle
    box(x, eaves - 0.3, Z, X, eaves, Z + 0.12, DARK);
    // Toit à deux pans, pignon sur la façade : on reconnaît l'entrée de loin.
    const rise = s.top - eaves;
    const over = 0.7;
    const drop = (rise * over) / half;
    const roof = ROOFS[s.look ?? ''] ?? TILES[luck % TILES.length];
    const slice = (wide: number, low: number, high: number, deep: number) => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-wide, low), new THREE.Vector2(wide, low), new THREE.Vector2(0, high)]), { depth: deep, bevelEnabled: false });
    put(slice(half + over, -drop, rise, long + 0.8).translate(0, eaves, -(long + 0.8) / 2), roof);
    put(slice(half * 0.8, 0.05, rise * 0.82, 0.1).translate(0, eaves, Z + 0.4), tone(color, 1.15));
    if (home && luck % 2) box(-0.1, eaves, Z + 0.45, 0.1, eaves + rise * 0.8, Z + 0.56, DARK); // colombage
    if (home && luck % 3 === 0) { // fenêtre de grenier
      box(-0.6, eaves + 0.5, Z + 0.45, 0.6, eaves + 1.7, Z + 0.55, DARK);
      box(-0.42, eaves + 0.65, Z + 0.5, 0.42, eaves + 1.55, Z + 0.6, GLOW);
    }
    // Porte au milieu, ou de côté pour une maison sur deux.
    const door = home && luck % 4 > 1 ? -half * 0.45 : 0;
    box(door - 0.9, s.y, Z - 0.1, door + 0.9, s.y + 3.1, Z + 0.12, DARK);
    box(door - 0.68, s.y, Z, door + 0.68, s.y + 2.85, Z + 0.16, home ? [0x6b4a30, 0x4f6b5a, 0x6a4048, 0x46586b][luck % 4] : WOOD);
    const panes = door ? [half * 0.4] : [-half * 0.64, half * 0.64];
    for (const a of panes) {
      box(a - 0.67, s.y + 1.5, Z, a + 0.67, s.y + 3.1, Z + 0.12, DARK);
      box(a - 0.5, s.y + 1.7, Z, a + 0.5, s.y + 2.9, Z + 0.17, home && luck % 5 === 0 ? 0x4a4438 : GLOW); // certains dorment déjà
      if (home) for (const [i, hue] of [0xc46a5a, 0xd8b04a, 0xc46a5a].entries()) { box(a - 0.6 + i * 0.42, s.y + 1.4, Z + 0.1, a - 0.25 + i * 0.42, s.y + 1.72, Z + 0.4, hue); } // jardinière
    }
    for (const [a, way] of [[x, -1], [X, 1]]) for (const b of [-long * 0.2, long * 0.22]) { // côtés
      box(Math.min(a, a + way * 0.1), s.y + 1.6, b - 0.5, Math.max(a, a + way * 0.1), s.y + 2.9, b + 0.5, DARK);
      box(Math.min(a, a + way * 0.14), s.y + 1.75, b - 0.36, Math.max(a, a + way * 0.14), s.y + 2.75, b + 0.36, GLOW);
    }
    const flue = luck % 2 ? -half * 0.5 : half * 0.5;
    box(flue - 0.5, eaves, -long * 0.3, flue + 0.5, s.top + 0.6, -long * 0.3 + 1, 0x5a5048); // cheminée
    if (home && luck % 3 === 1) for (let i = 0; i < 6; i++) put(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 6).rotateX(Math.PI / 2).translate(X + 0.35, s.y + 0.2 + (i % 2) * 0.38, -long * 0.3 + Math.floor(i / 2) * 1.15), WOOD); // bois de chauffe
    if (s.look === 'forge') awning(x, s.y + 3.6, Z, X, s.y + 4.1, Z + 4.4, 0x55606e);
    if (s.look === 'moulin') { // la roue, dans la rivière derrière
      const hub = new THREE.Vector3(0, 1.2, z - 1.1);
      put(new THREE.TorusGeometry(2.3, 0.16, 5, 14).translate(hub.x, hub.y, hub.z), DARK);
      for (let i = 0; i < 8; i++) put(new THREE.BoxGeometry(0.16, 4.9, 0.9).rotateZ((i * Math.PI) / 8).translate(hub.x, hub.y, hub.z), WOOD);
      put(new THREE.CylinderGeometry(0.2, 0.2, 2, 6).rotateX(Math.PI / 2).translate(hub.x, hub.y, z - 0.4), DARK);
    }
  }

  const matte = toon(0xffffff);
  matte.vertexColors = true;
  const shine = new Map([...SHINE].map((color) => { const m = toon(color); m.emissive.set(color).multiplyScalar(0.7); return [`lueur${color}`, m]; }));
  for (const [key, list] of heaps) {
    const kind = key.split(':')[0];
    const mesh = new THREE.Mesh(mergeGeometries(list), shine.get(kind) ?? matte);
    mesh.castShadow = kind === 'relief';
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
