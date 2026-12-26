// Décors d'arène à l'essai (touche H, docs/GRAPHISMES.md) : une carrière pour le golem, une aire sur la lave pour la vouivre.
// Décor seulement, aucune règle touchée. Ce qui a du volume est HORS du cercle de jeu, ou assez bas pour ne rien cacher (14 cm).
import * as THREE from 'three';
import { ARENA } from '../../../shared/src/boss.ts';
import { toon } from './scene.ts';

/** Ce qu'un décor remplace dans l'arène ordinaire (noms posés par buildArena). */
const REPLACED = ['sol', 'muret', 'pilier'];
/** Près du bord, rien de haut : la caméra regarde le chasseur de derrière, par-dessus le décor. */
const cap = (r: number) => 1.5 + 0.4 * (r - ARENA);

export class Decors {
  private readonly scene: THREE.Scene;
  private readonly groups: Record<string, THREE.Group>;
  private shown = '';

  /** À construire avant Ambiance, qui assombrit tout le décor présent. */
  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.groups = { golem: carriere(), vouivre: aire() };
    for (const g of Object.values(this.groups)) { g.visible = false; scene.add(g); }
  }

  /** Le décor de ce monstre, s'il en a un ; sinon (ou avec '') l'arène ordinaire. */
  use(foe: string): void {
    const next = foe in this.groups ? foe : '';
    if (next === this.shown) return;
    this.shown = next;
    for (const [id, g] of Object.entries(this.groups)) g.visible = id === next;
    for (const o of this.scene.children) if (REPLACED.includes(o.name)) o.visible = !next;
  }
}

/** De quoi poser un décor : le même à chaque fois pour une même graine. */
function kit(seed: number) {
  const group = new THREE.Group();
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (a: number, b: number) => a + (b - a) * random();
  const spot = new THREE.Object3D();
  const tone = new THREE.Color();
  /** Beaucoup d'objets identiques d'un coup : `at` place chacun. `vary` : chacun a son ton. */
  const many = (count: number, geometry: THREE.BufferGeometry, color: number, at: (i: number) => void, { shade = true, vary = 0.14 } = {}) => {
    const mesh = new THREE.InstancedMesh(geometry, toon(0xffffff), count);
    for (let i = 0; i < count; i++) {
      spot.rotation.set(0, 0, 0);
      at(i);
      spot.updateMatrix();
      mesh.setMatrixAt(i, spot.matrix);
      mesh.setColorAt(i, tone.set(color).multiplyScalar(between(1 - vary, 1 + vary)));
    }
    mesh.castShadow = mesh.receiveShadow = shade;
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const around = (a: number, r: number, y: number) => spot.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
  const turn = (i: number, count: number) => ((i + between(-0.3, 0.3)) / count) * Math.PI * 2;
  /** Au hasard sur le sol de jeu, sans s'entasser au centre. */
  const inside = (margin = 1) => [random() * Math.PI * 2, Math.sqrt(random()) * (ARENA - margin)] as const;
  return { group, random, between, spot, many, around, turn, inside };
}
type Kit = ReturnType<typeof kit>;

const rock = new THREE.DodecahedronGeometry(1); // non indexé : chaque face a sa propre lumière, les arêtes restent franches
const block = new THREE.BoxGeometry(1, 1, 1);

/** Le relief du sol : dalles affleurantes et cailloux. Très bas, rien qui gêne la course ni cache un effet. */
function relief({ many, inside, spot, between, random }: Kit, slab: number, pebble: number): void {
  many(230, new THREE.CylinderGeometry(1, 1.25, 1, 6), slab, () => {
    const [a, r] = inside(2);
    const h = between(0.09, 0.14);
    spot.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
    spot.rotation.y = random() * 6.3;
    spot.scale.set(between(0.6, 2), h, between(0.5, 1.4));
  });
  many(1300, rock, pebble, () => {
    const [a, r] = inside(0.5);
    const s = between(0.06, 0.17);
    spot.position.set(Math.cos(a) * r, s * 0.4, Math.sin(a) * r);
    spot.rotation.set(random() * 6.3, random() * 6.3, random() * 6.3);
    spot.scale.set(s, s * 0.7, s);
  }, { vary: 0.25 });
}

function carriere(): THREE.Group {
  const k = kit(23);
  const { group, random, between, spot, many, around, turn } = k;
  floor(group, random, { base: '#6a5846', patches: [[520, '#5d4c3c66', 8, 40], [380, '#7a675166', 6, 30], [150, '#6f6a6288', 10, 34]], grit: ['#9a8c78', '#83776a'], marks: ['#8d8070', '#857868'] });
  relief(k, 0x94826a, 0x9d8f7a);
  // Des amas de roche en relief derrière le bord, de plus en plus hauts.
  const heaps = Array.from({ length: 22 }, (_, i) => ({ a: turn(i, 22), r: ARENA + between(12, 26) }));
  many(heaps.length * 7, rock, 0xa08a6e, (i) => {
    const heap = heaps[Math.floor(i / 7)];
    const level = (i % 7) / 6; // de la base au sommet
    const s = (1 - 0.6 * level) * between(2, 3.4);
    around(heap.a + (between(-2.5, 2.5) * (1 - level)) / heap.r, heap.r + between(-2.5, 2.5) * (1 - level), level * (cap(heap.r) - s));
    spot.rotation.set(random() * 6.3, random() * 6.3, random() * 6.3);
    spot.scale.set(s, s * between(0.8, 1.3), s);
  });
  // Au bord du jeu : des éboulis, là où était le muret.
  for (const [count, from, to, small, big, color] of [[150, 0.9, 2.8, 0.7, 2.1, 0x8b7e6e], [120, 2.5, 7, 0.3, 1, 0x62574c]] as const) {
    many(count, rock, color, (i) => {
      const s = between(small, big);
      around(turn(i, count), ARENA + between(from, to), s * 0.4);
      spot.rotation.set(random() * 6.3, random() * 6.3, random() * 6.3);
      spot.scale.set(s, s * between(0.6, 1), s);
    });
  }
  // Blocs déjà taillés, empilés par petits tas.
  const piles = Array.from({ length: 11 }, (_, i) => ({ a: turn(i, 11), r: ARENA + between(4, 8) }));
  many(piles.length * 6, block, 0xd2c4a6, (i) => {
    const pile = piles[Math.floor(i / 6)];
    const k = i % 6; // trois en bas, deux au milieu, un en haut
    const [row, col] = k < 3 ? [0, k - 1] : k < 5 ? [1, k - 3.5] : [2, 0];
    around(pile.a + (col * 3.4) / pile.r, pile.r + between(-0.3, 0.3), 0.9 + row * 1.8);
    spot.rotation.y = -pile.a + between(-0.08, 0.08);
    spot.scale.set(2.3, 1.8, 3.2);
  });
  // Échafaudages et potences de bois.
  const cranes = Array.from({ length: 7 }, (_, i) => ({ a: turn(i, 7) + 0.25, r: ARENA + between(9, 13) }));
  const BIG = 1.6;
  const beams: [dx: number, y: number, w: number, h: number, tilt: number][] = [[-1.6, 3, 0.35, 6, 0], [1.6, 3, 0.35, 6, 0], [0, 3.2, 3.6, 0.25, 0], [0, 6.1, 4, 0.35, 0], [0, 3, 0.2, 6.2, 0.5], [2.6, 7, 3.4, 0.3, 0.45]];
  many(cranes.length * beams.length, block, 0xa06a3c, (i) => {
    const crane = cranes[Math.floor(i / beams.length)];
    const [dx, y, w, h, tilt] = beams[i % beams.length];
    around(crane.a + (dx * BIG) / crane.r, crane.r, y * BIG);
    spot.rotation.set(0, Math.PI / 2 - crane.a, tilt, 'YXZ'); // face au centre de l'arène
    spot.scale.set(w * BIG, h * BIG, 0.6);
  });
  // Pierres à runes : la même lueur que celles du golem.
  const runes = Array.from({ length: 9 }, (_, i) => ({ a: turn(i, 9) + 0.6, r: ARENA + between(2.6, 3.4), h: between(3.6, 5) }));
  many(runes.length, block, 0x55504c, (i) => {
    const { a, r, h } = runes[i];
    around(a, r, h / 2);
    spot.rotation.y = -a;
    spot.scale.set(1.3, h, 2.4);
  });
  const glow = many(runes.length * 3, block, 0x3a2c10, (i) => {
    const { a, r, h } = runes[Math.floor(i / 3)];
    const k = i % 3;
    around(a + ((k - 1) * 0.55) / r, r - 0.75, h * 0.55 + (k === 1 ? 0.6 : 0));
    spot.rotation.y = -a;
    spot.scale.set(0.14, 1.3, 0.34);
  }, { shade: false, vary: 0 });
  (glow.material as THREE.MeshToonMaterial).emissive.set(0xffc83a);
  (glow.material as THREE.MeshToonMaterial).emissiveIntensity = 1.8;
  // Au fond : le front de taille, en gradins. Loin, pour ne jamais passer devant la caméra.
  for (const [i, [count, r, height, color]] of ([[64, 34, 6, 0x8a7a66], [56, 46, 13, 0x7b6a5a], [48, 60, 21, 0x6b5b52]] as const).entries()) {
    const n = count * 2; // deux fois plus de pans, plus étroits : la paroi est découpée
    const width = ((ARENA + r) * Math.PI * 2) / n;
    const walls = Array.from({ length: n }, (_, k) => {
      const a = ((k + i * 0.37) / n) * Math.PI * 2;
      return { a, r: ARENA + r + between(-3.5, 3.5), h: height * between(0.55, 1.3), twist: -a + between(-0.18, 0.18), deep: between(8, 13), wide: width * between(1.1, 1.6) };
    });
    many(n, block, color, (k) => {
      const w = walls[k];
      around(w.a, w.r, w.h / 2 - 1);
      spot.rotation.y = w.twist;
      spot.scale.set(w.deep, w.h, w.wide);
    }, { shade: false, vary: 0.24 });
    many(n, block, 0xb39c7c, (k) => { // l'assise du dessus, plus claire et en saillie : on lit les gradins
      const w = walls[k];
      around(w.a, w.r, w.h - 1);
      spot.rotation.y = w.twist;
      spot.scale.set(w.deep + 0.8, 0.7, w.wide * 0.96);
    }, { shade: false });
    many(count, rock, color, (k) => { // des blocs tombés au pied de chaque gradin
      const s = between(1, 2.6);
      around(turn(k, count), ARENA + r - between(5.5, 7.5), s * 0.5);
      spot.rotation.set(random() * 6.3, random() * 6.3, 0);
      spot.scale.setScalar(s);
    }, { shade: false });
  }
  return group;
}

/** L'aire de la vouivre : un plateau de basalte au milieu de la lave, des orgues rocheuses, les restes de ses proies, ses nids. */
function aire(): THREE.Group {
  const k = kit(61);
  const { group, random, between, spot, many, around, turn } = k;
  floor(group, random, { base: '#4a4044', patches: [[480, '#38303466', 8, 40], [360, '#5c4c4a66', 6, 28], [90, '#6e3a2a55', 8, 26]], grit: ['#776a6c', '#5f5356'], marks: ['#6f6568', '#665c60'] });
  relief(k, 0x584c50, 0x6a5c5e);

  // La lave, au-delà du bord : des croûtes noires dans un lac orange.
  const crust = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const pen = crust.getContext('2d')!;
  pen.fillStyle = '#e8661c';
  pen.fillRect(0, 0, 256, 256);
  const blob = (color: string, x: number, y: number, r: number) => {
    pen.fillStyle = color;
    for (let a = -r; a < r; a += 4) for (let b = -r; b < r; b += 4) if (Math.hypot(a, b) < r * (0.6 + 0.4 * random())) pen.fillRect((x + a + 256) % 256, (y + b + 256) % 256, 4, 4);
  };
  for (let i = 0; i < 60; i++) blob('#ffb53a', random() * 256, random() * 256, between(8, 18));
  for (let i = 0; i < 130; i++) blob(random() < 0.5 ? '#3a1712' : '#5a2014', random() * 256, random() * 256, between(9, 26));
  const map = new THREE.CanvasTexture(crust);
  Object.assign(map, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.NearestFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  map.repeat.set(9, 9);
  const lava = new THREE.Mesh(new THREE.RingGeometry(ARENA + 7, ARENA + 110, 96, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map }));
  lava.position.y = -0.1;
  group.add(lava);

  // Le bord du plateau : roches sombres, puis une rive déchiquetée.
  for (const [count, from, to, small, big] of [[150, 0.9, 2.8, 0.6, 1.8], [130, 5.5, 8.5, 1, 2.4]] as const) {
    many(count, rock, 0x54464a, (i) => {
      const s = between(small, big);
      around(turn(i, count), ARENA + between(from, to), s * 0.3);
      spot.rotation.set(random() * 6.3, random() * 6.3, random() * 6.3);
      spot.scale.set(s, s * between(0.6, 1), s);
    });
  }
  // Orgues de basalte : des bouquets de prismes qui sortent de la lave.
  const column = new THREE.CylinderGeometry(1, 1, 1, 6);
  const organs = Array.from({ length: 34 }, (_, i) => ({ a: turn(i, 34), r: ARENA + (i % 2 ? between(11, 19) : between(24, 42)) }));
  many(organs.length * 7, column, 0x55474e, (i) => {
    const organ = organs[Math.floor(i / 7)];
    const n = i % 7; // un au milieu, six autour
    const r = organ.r + (n ? Math.sin(n) * 2.4 : 0);
    const h = cap(r) * (n ? between(0.35, 0.85) : 1.1);
    around(organ.a + (n ? (Math.cos(n) * 2.4) / organ.r : 0), r, h / 2 - 1);
    spot.scale.set(1.45, h + 1, 1.45);
  }, { vary: 0.2 });
  // Les restes de ses proies : des cages thoraciques à moitié enfouies.
  const rib = new THREE.TorusGeometry(1, 0.11, 5, 12, Math.PI);
  const remains = Array.from({ length: 5 }, (_, i) => ({ a: turn(i, 5) + 0.35, r: ARENA + between(3.5, 4.5), lean: between(-0.3, 0.3) }));
  many(remains.length * 5, rib, 0xd8ccb0, (i) => {
    const bones = remains[Math.floor(i / 5)];
    const n = i % 5;
    around(bones.a + ((n - 2) * 1.5) / bones.r, bones.r, 0);
    spot.rotation.set(0, Math.PI / 2 - bones.a + Math.PI / 2, bones.lean); // l'arc en travers de la ligne des côtes
    const s = 3.6 - Math.abs(n - 2) * 0.6;
    spot.scale.set(s, s * 1.15, s);
  });
  // Ses nids : des couronnes de branches et leurs œufs.
  const nests = Array.from({ length: 4 }, (_, i) => ({ a: turn(i, 4) + 1.1, r: ARENA + 4.5 }));
  const centre = (n: number) => [Math.cos(nests[n].a) * nests[n].r, Math.sin(nests[n].a) * nests[n].r] as const;
  many(nests.length * 40, block, 0x6b4a2e, (i) => {
    const [x, z] = centre(Math.floor(i / 40));
    const a = random() * 6.3;
    spot.position.set(x + Math.cos(a) * 2.6, between(0.3, 1.3), z + Math.sin(a) * 2.6);
    spot.rotation.set(between(-0.35, 0.35), -a + Math.PI / 2 + between(-0.4, 0.4), between(-0.35, 0.35));
    spot.scale.set(between(1.4, 2.4), 0.2, 0.24);
  }, { vary: 0.3 });
  many(nests.length * 3, new THREE.SphereGeometry(1, 8, 6), 0xe9d9b4, (i) => {
    const [x, z] = centre(Math.floor(i / 3));
    const a = (i % 3) * 2.1;
    spot.position.set(x + Math.cos(a) * 1.1, 1.1, z + Math.sin(a) * 0.8);
    spot.rotation.set(between(-0.3, 0.3), 0, between(-0.3, 0.3));
    spot.scale.set(0.85, 1.25, 0.85);
  });
  return group;
}

interface Soil { base: string; patches: [count: number, color: string, small: number, big: number][]; grit: [string, string]; marks: [string, string] }

/** Un sol peint : bosses, plaques et gravier. Les anneaux et allées de pavés restent : ils servent de repères de vitesse. */
function floor(group: THREE.Group, random: () => number, soil: Soil): void {
  const PX = 26 / 2.4; // points par mètre, comme les dalles de l'arène
  const size = Math.ceil(2 * (ARENA + 1) * PX);
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const pen = canvas.getContext('2d')!;
  const fill = (color: string, x: number, y: number, w: number, h: number) => { pen.fillStyle = color; pen.fillRect(Math.round(x), Math.round(y), w, h); };
  fill(soil.base, 0, 0, size, size);
  const patch = (color: string, x: number, y: number, r: number) => {
    for (let a = -r; a < r; a += 3) for (let b = -r; b < r; b += 3) if (Math.hypot(a, b) < r * (0.65 + 0.35 * random())) fill(color, x + a, y + b, 3, 3);
  };
  // De faux reliefs : chaque bosse a son ombre d'un côté et son arête éclairée de l'autre (le soleil vient toujours du même).
  for (let i = 0; i < 240; i++) {
    const [x, y, r] = [random() * size, random() * size, 7 + random() * 24];
    patch('#00000055', x + 4, y + 7, r);
    patch('#ffffff2c', x - 3, y - 4, r * 0.94);
    patch(soil.base + 'a8', x, y, r * 0.84);
  }
  for (const [count, color, small, big] of soil.patches) for (let i = 0; i < count; i++) patch(color, random() * size, random() * size, small + random() * (big - small));
  for (let i = 0; i < 5200; i++) { // gravier : une arête claire, une ombre
    const [x, y, w] = [random() * size, random() * size, 2 + Math.floor(random() * 3)];
    fill('#2e251d99', x, y + 2, w, 1);
    fill(soil.grit[random() < 0.5 ? 0 : 1], x, y, w, 2);
  }
  const mid = size / 2;
  for (let x = 0; x < size; x += 13) for (let y = 0; y < size; y += 13) {
    const [cx, cz] = [(x + 6 - mid) / PX, (y + 6 - mid) / PX];
    const r = Math.hypot(cx, cz);
    const mark = r % 30 < 2.4 || (r > 8 && Math.min(Math.abs(cx), Math.abs(cz)) < 1.3);
    if (mark && random() < 0.82) fill(soil.marks[random() < 0.5 ? 0 : 1], x + 1, y + 1, 11, 11);
  }
  const map = new THREE.CanvasTexture(canvas);
  Object.assign(map, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.NearestFilter, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 16 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(ARENA + 0.8, 96).rotateX(-Math.PI / 2), toon(0xffffff, map));
  ground.material.userData.noWear = true; // l'usure « dalle par dalle » de l'ambiance n'a pas de sens sur de la terre
  ground.position.y = 0.012;
  ground.receiveShadow = true;
  group.add(ground);
}
