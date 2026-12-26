// Le bourg en volumes simples, d'après shared/src/content/bourg.ts. Rien ici ne bloque le passage : seules les règles le font.
// Tout ce qui a la même couleur devient un seul maillage : quelques dizaines de dessins au lieu de centaines.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Floor, type Solid, type Town, corners, heightAt } from '../../../shared/src/ville.ts';
import { toon } from '../maquette3d/scene.ts';

const [WOOD, DARK, STONE, IRON, CREAM, GLOW, EMBER] = [0x7a5638, 0x4a3222, 0x8d8272, 0x4a4a55, 0xe8d9b5, 0xffc46b, 0xff7a2c];
const ROOFS: Record<string, number> = { guilde: 0xa23b32, forge: 0x55606e, coffre: 0x4f6b8a, echoppe: 0x3f8a72, taverne: 0xb0752f, tour: 0x4f5a78 };
const SHINE = new Set([GLOW, EMBER, 0x5ad0ff]);

export function buildTown(scene: THREE.Scene, town: Town): THREE.Mesh[] {
  const heaps = new Map<number, THREE.BufferGeometry[]>();
  const put = (geometry: THREE.BufferGeometry, color: number): void => {
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    plain.deleteAttribute('uv');
    plain.computeVertexNormals(); // des facettes franches, comme les personnages
    if (!heaps.has(color)) heaps.set(color, []);
    heaps.get(color)!.push(plain);
  };
  /** Une boîte, d'un coin à l'autre. */
  const box = (x: number, y: number, z: number, X: number, Y: number, Z: number, color: number) =>
    put(new THREE.BoxGeometry(X - x, Y - y, Z - z).translate((x + X) / 2, (y + Y) / 2, (z + Z) / 2), color);
  const prism = (ring: readonly (readonly [number, number])[], y: number, top: number, color: number) =>
    put(new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: top - y, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), color);

  for (const f of town.floors) drawFloor(f);
  parapets();
  for (const s of town.solids) drawSolid(s);

  function drawFloor(f: Floor): void {
    const color = parseInt(f.tint, 16);
    const low = Math.min(f.y, f.end ?? f.y);
    const base = f.type === 'bridge' || f.tint === '7a5638' ? low - 0.25 : -1;
    if (f.type === 'stairs') {
      const steps = Math.round(Math.abs(f.end! - f.y) / 0.25);
      for (let i = 0; i < steps; i++) {
        const [a, b] = [i / steps, (i + 1) / steps];
        const top = Math.max(f.y, f.end!) - (f.end! < f.y ? i : steps - 1 - i) * 0.25;
        const tone = i % 2 ? color : new THREE.Color(color).multiplyScalar(0.86).getHex();
        if (f.axis === 'x') box(f.x + a * (f.X - f.x), base, f.z, f.x + b * (f.X - f.x), top, f.Z, tone);
        else box(f.x, base, f.z + a * (f.Z - f.z), f.X, top, f.z + b * (f.Z - f.z), tone);
      }
      return;
    }
    const slab = new THREE.BoxGeometry(f.X - f.x, 1, f.Z - f.z).translate((f.x + f.X) / 2, 0.5, (f.z + f.Z) / 2);
    const at = slab.getAttribute('position');
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) > 0.5 ? heightAt(f, at.getX(i), at.getZ(i)) : base);
    put(slab, color);
    if (f.name === 'Jardin') return;
    // Quelques dalles d'un autre ton : sur un sol uni on ne sent pas sa vitesse.
    const tones = [0.9, 1.1].map((k) => new THREE.Color(color).multiplyScalar(k).getHex());
    if (f.type) return;
    for (let x = f.x; x < f.X - 1; x += 2) for (let z = f.z; z < f.Z - 1; z += 2) {
      const pick = Math.abs(Math.round(x * 7 + z * 13 + x * z)) % 5;
      if (pick < 2) put(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2).translate(x + 1, f.y + 0.02, z + 1), tones[pick]);
    }
  }

  /** Un muret partout où le sol s'arrête : il montre la limite que les règles imposent déjà. */
  function parapets(): void {
    for (const f of town.floors) {
      const wood = f.tint === '7a5638';
      const sides: [number, number, number, number, number, number][] = [[f.x, f.z, f.X, f.z, 0, -1], [f.x, f.Z, f.X, f.Z, 0, 1], [f.x, f.z, f.x, f.Z, -1, 0], [f.X, f.z, f.X, f.Z, 1, 0]];
      for (const [x, z, X, Z, ox, oz] of sides) {
        const n = Math.round(Math.hypot(X - x, Z - z));
        for (let i = 0; i < n; i++) {
          const [mx, mz] = [x + ((i + 0.5) / n) * (X - x), z + ((i + 0.5) / n) * (Z - z)];
          const y = heightAt(f, mx, mz);
          const beside = town.floors.filter((g) => g !== f && mx + ox * 0.3 >= g.x && mx + ox * 0.3 <= g.X && mz + oz * 0.3 >= g.z && mz + oz * 0.3 <= g.Z).map((g) => heightAt(g, mx + ox * 0.3, mz + oz * 0.3));
          if (beside.some((h) => h > y - town.player.step)) continue; // ça continue, ou c'est le pied d'un mur
          const [cx, cz] = [mx + ox * 0.15, mz + oz * 0.15];
          const [w, d] = ox ? [0.2, 0.52] : [0.52, 0.2];
          box(cx - w, y - (wood ? 0.1 : 0.4), cz - d, cx + w, y + (wood ? 0.9 : 1.05), cz + d, wood ? DARK : i % 4 === 0 ? 0x7a7166 : 0x6d655b);
        }
      }
    }
  }

  function drawSolid(s: Solid): void {
    const color = s.tint ? parseInt(s.tint, 16) : STONE;
    const ring = corners(s);
    const [x, X] = [Math.min(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[0]))];
    const [z, Z] = [Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[1]))];
    const [cx, cz] = [(x + X) / 2, (z + Z) / 2];
    if (s.kind === 'tree') {
      put(new THREE.CylinderGeometry(0.25, 0.4, 2.4, 6).translate(cx, s.y + 1.2, cz), DARK);
      const tall = s.top - s.y;
      for (const [k, r, tone] of [[0.24, 2.3, 0x3f5a3c], [0.46, 1.8, 0x4a6845], [0.68, 1.2, 0x58784f]]) put(new THREE.ConeGeometry(r, tall * 0.42, 7).translate(cx, s.y + tall * (k + 0.14), cz), tone);
      return;
    }
    if (s.kind === 'house') return house(s, x, z, X, Z, color);
    if (s.kind === 'tower') {
      const eaves = s.top - 6;
      box(x, s.y - 0.5, z, X, eaves, Z, color);
      box(x - 0.5, eaves - 1.6, z - 0.5, X + 0.5, eaves - 0.2, Z + 0.5, WOOD);
      put(new THREE.ConeGeometry((X - x) * 0.92, 6, 4).rotateY(Math.PI / 4).translate(cx, eaves + 3, cz), ROOFS.tour);
      for (const y of [6, 10]) box(x - 0.08, s.y + y, cz - 0.4, x, s.y + y + 1.6, cz + 0.4, GLOW);
      door(x, cz, s.y, 'W');
      return;
    }
    if (s.outline) prism(s.outline, s.y - 0.3, s.kind === 'water' ? s.y + 0.05 : s.top, color);
    const y = s.y;
    switch (s.look) {
      case 'fontaine':
        prism(ring.map(([a, b]) => [cx + (a - cx) * 0.8, cz + (b - cz) * 0.8] as const), y, s.top + 0.04, 0x4b8f9c);
        put(new THREE.CylinderGeometry(0.35, 0.5, 2.6, 6).translate(cx, y + 1.3, cz), STONE);
        put(new THREE.CylinderGeometry(1.1, 0.4, 0.5, 8).translate(cx, y + 2.6, cz), STONE);
        put(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 8).translate(cx, y + 2.86, cz), 0x6fb6c2);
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
        box(x, y + 0.7, z + 0.15, X, s.top, Z - 0.15, IRON);
        return;
      case 'malle':
        box(x, y, z, X, y + 0.9, Z, color);
        box(x - 0.05, y + 0.9, z - 0.05, X + 0.05, s.top, Z + 0.05, DARK);
        for (const a of [z + 0.3, Z - 0.5]) box(x - 0.08, y, a, X + 0.08, s.top + 0.03, a + 0.2, 0xc9a568);
        return;
      case 'etal':
        box(x, y, z, X, s.top, Z, color);
        ['d8382e', 'f0a92c', '5ad0ff', '7fbf5a', 'c08cf5'].forEach((hue, i) => put(new THREE.CylinderGeometry(0.12, 0.28, 0.7, 7).translate(cx, s.top + 0.35, z + 0.7 + i * 1.1), parseInt(hue, 16))); // fioles
        for (const a of [z, Z - 0.2]) box(x, y, a, x + 0.2, y + 3.2, a + 0.2, DARK);
        awning(x - 0.6, y + 3.2, z - 0.4, X + 1.2, y + 4, Z + 0.4, ROOFS.echoppe);
        return;
      case 'tonneau': return put(new THREE.CylinderGeometry(0.6, 0.6, 1.5, 9).translate(cx, y + 0.75, cz), color);
    }
    if (!s.outline) box(x, s.kind === 'box' && y > 5 ? y : y - 0.05, z, X, s.top, Z, color);
  }

  /** Une toile rayée. */
  function awning(x: number, y: number, z: number, X: number, Y: number, Z: number, color: number): void {
    const wide = X - x > Z - z;
    const n = Math.round((wide ? X - x : Z - z) / 0.9);
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n];
      if (wide) box(x + a * (X - x), y, z, x + b * (X - x), y + (Y - y) / 2, Z, i % 2 ? CREAM : color);
      else box(x, y, z + a * (Z - z), X, y + (Y - y) / 2, z + b * (Z - z), i % 2 ? CREAM : color);
    }
  }

  /** Porte à la taille des chasseurs (2,44 m), au milieu d'une façade. */
  function door(x: number, z: number, y: number, facing: string): void {
    const [w, d] = facing === 'E' || facing === 'W' ? [0.12, 0.9] : [0.9, 0.12];
    box(x - w, y, z - d, x + w, y + 3.1, z + d, DARK);
  }

  function house(s: Solid, x: number, z: number, X: number, Z: number, color: number): void {
    const facing = s.facing ?? 'S';
    const side = facing === 'E' || facing === 'W'; // façade tournée vers x
    const eaves = s.y + (s.top - s.y) * 0.56;
    const [cx, cz] = [(x + X) / 2, (z + Z) / 2];
    box(x, s.y - 0.1, z, X, eaves, Z, color);
    box(x - 0.12, s.y - 0.1, z - 0.12, X + 0.12, s.y + 0.8, Z + 0.12, 0x5a5048); // soubassement de pierre
    for (const a of [x, X]) for (const b of [z, Z]) box(a - 0.18, s.y, b - 0.18, a + 0.18, eaves, b + 0.18, DARK); // poteaux d'angle
    // Toit à deux pans, pignon sur la façade : on reconnaît l'entrée de loin.
    const [half, long] = side ? [(Z - z) / 2, X - x] : [(X - x) / 2, Z - z];
    const over = 0.7;
    const rise = s.top - eaves;
    const drop = (rise * over) / half;
    const shell = (r: number, up: number, len: number, tone: number) => {
      const shape = new THREE.Shape([new THREE.Vector2(-r, -up), new THREE.Vector2(r, -up), new THREE.Vector2(0, rise)]);
      const g = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false }).translate(0, 0, -len / 2);
      put((side ? g.rotateY(Math.PI / 2) : g).translate(cx, eaves, cz), tone);
    };
    const roof = ROOFS[s.look ?? ''] ?? 0x7a4a3a;
    shell(half + over, drop, long + 0.8, roof);
    // Le pignon, en clair, un peu en avant du toit.
    const front = facing === 'E' ? X : facing === 'W' ? x : facing === 'S' ? Z : z;
    const out = facing === 'E' || facing === 'S' ? 1 : -1;
    const gable = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-half * 0.8, 0.05), new THREE.Vector2(half * 0.8, 0.05), new THREE.Vector2(0, rise * 0.82)]), { depth: 0.1, bevelEnabled: false }).translate(0, 0, -0.05);
    put((side ? gable.rotateY(Math.PI / 2).translate(front + out * 0.45, eaves, cz) : gable.translate(cx, eaves, front + out * 0.45)), new THREE.Color(color).multiplyScalar(1.15).getHex());
    door(side ? front : cx, side ? cz : front, s.y, facing);
    const span = side ? Z - z : X - x;
    for (const k of [-0.32, 0.32]) { // fenêtres éclairées
      const [a, b] = side ? [front, cz + k * span] : [cx + k * span, front];
      const [w, d] = side ? [0.1, 0.65] : [0.65, 0.1];
      box(a - w - 0.02, s.y + 1.5, b - d - 0.02, a + w + 0.02, s.y + 3.1, b + d + 0.02, DARK);
      box(a - w - 0.06, s.y + 1.7, b - (side ? d - 0.15 : d + 0.06), a + w + 0.06 - (side ? 0 : 0.27), s.y + 2.9, b + (side ? d - 0.15 : d + 0.06), GLOW);
    }
    if (s.look === 'forge') awning(X, s.y + 3.6, z, X + 4.4, s.y + 4.1, Z, 0x55606e);
    box(side ? cx - out * 1.5 - 0.5 : X - 2.4, eaves, side ? z + 1 : cz - 0.5, side ? cx - out * 1.5 + 0.5 : X - 1.4, s.top + 0.6, side ? z + 2 : cz + 0.5, 0x5a5048); // cheminée
    box(side ? front - out * 0.6 : x + 0.6, eaves - 0.3, side ? z : front, side ? front : X - 0.6, eaves, side ? Z : front + 0.12, DARK);
  }

  const meshes = [...heaps].map(([color, list]) => {
    const material = toon(color);
    if (SHINE.has(color)) material.emissive.set(color).multiplyScalar(0.7);
    material.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(mergeGeometries(list), material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  });
  const meadow = new THREE.Mesh(new THREE.CircleGeometry(190, 64).rotateX(-Math.PI / 2), toon(0x4d5a3a));
  meadow.position.y = -0.2;
  meadow.receiveShadow = true;
  scene.add(meadow);
  return meshes;
}

/** Ce qui arrête la vue de la caméra, en boîtes. */
export const blockers = (town: Town): THREE.Box3[] => [
  ...town.solids.filter((s) => (s.kind === 'house' || s.kind === 'tower') && !s.outline).map((s) => {
    const at = corners(s);
    return new THREE.Box3(new THREE.Vector3(at[0][0], s.y, at[0][1]), new THREE.Vector3(at[2][0], s.kind === 'house' ? s.y + (s.top - s.y) * 0.75 : s.top, at[2][1]));
  }),
  ...town.floors.filter((f) => !f.type && f.y > 1).map((f) => new THREE.Box3(new THREE.Vector3(f.x, -1, f.z), new THREE.Vector3(f.X, f.y + 0.3, f.Z))),
];

