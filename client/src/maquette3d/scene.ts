// Décor, modèles et rendu « pixel art » : image calculée petite puis agrandie, aplats de couleur, contours.
// Tous les modèles sont les nôtres (tools/blender/).
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { ARENA } from '../../../shared/src/boss.ts';
import epeeData from './assets/chasseur.glb?gz';
import lamesData from './assets/lames.glb?gz';
import arcData from './assets/arc.glb?gz';
import lanceData from './assets/lance.glb?gz';
import behemothData from './assets/behemoth.glb?gz';
import vouivreData from './assets/vouivre.glb?gz';
import armesData from './assets/armes.glb?gz';
import armuresData from './assets/armures.glb?gz';
import chevalData from './assets/cheval.glb?gz';
import { readWardrobe, wear } from './armes.ts';
import { LEATHER } from '../../../shared/src/content/armor.ts';

const SUN = new THREE.Vector3(-24, 48, 20);

// Aplats : 4 niveaux de lumière au lieu d'un dégradé.
const ramp = new THREE.DataTexture(new Uint8Array([70, 120, 185, 255]), 4, 1, THREE.RedFormat);
ramp.needsUpdate = true;

export const toon = (color: number, map: THREE.Texture | null = null) => new THREE.MeshToonMaterial({ color, map, gradientMap: ramp });

async function unpack(base64: string): Promise<GLTF> {
  const packed = new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))]);
  const bytes = await new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return new GLTFLoader().parseAsync(bytes, '');
}

export function dress(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const old = o.material as THREE.MeshStandardMaterial;
    const flat = toon(0xffffff, old.map);
    flat.name = old.name;
    flat.color.copy(old.color);
    flat.emissive.copy(old.emissive); // les braises et les yeux brillent
    o.material = flat;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false; // les boîtes englobantes d'un squelette animé sont fausses
    o.visible = !layerOf(o).endsWith('_casse');
  });
}

/** Un modèle prêt à jouer, à partir de son fichier compressé. */
export async function loadModel(base64: string): Promise<GLTF> {
  const model = await unpack(base64);
  dress(model.scene);
  return model;
}

/** Couche d'un maillage (tools/blender/kit.py, layer) : « corps », « queue », « queue_casse »… */
export function layerOf(mesh: THREE.Object3D): string {
  // Plusieurs matières : three.js range un maillage par matière dans un groupe. Il ajoute aussi des numéros aux noms déjà pris.
  return (mesh.parent instanceof THREE.Group ? mesh.parent.name : mesh.name).replace(/[._]?\d+$/, '');
}

/** Fige une couche d'un modèle animé dans sa pose du moment : un morceau indépendant, centré sur lui-même. */
export function breakOff(meshes: THREE.Mesh[]): THREE.Group {
  if (!meshes.length) throw new Error('morceau absent du modèle');
  const piece = new THREE.Group();
  const box = new THREE.Box3();
  const point = new THREE.Vector3();
  for (const mesh of meshes) {
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry; // des facettes, comme le modèle
    const probe = mesh.geometry.index;
    const count = source.getAttribute('position').count;
    const at = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      mesh.getVertexPosition(probe ? probe.getX(i) : i, point).applyMatrix4(mesh.matrixWorld).toArray(at, i * 3);
      box.expandByPoint(point);
    }
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3));
    geometry.computeVertexNormals();
    const copy = new THREE.Mesh(geometry, (mesh.material as THREE.Material).clone());
    copy.castShadow = copy.receiveShadow = true;
    piece.add(copy);
  }
  const middle = box.getCenter(new THREE.Vector3());
  for (const copy of piece.children as THREE.Mesh[]) copy.geometry.translate(-middle.x, -middle.y, -middle.z);
  piece.position.copy(middle);
  return piece;
}

export async function loadActors() {
  // Une page publiée n'a pas le droit de « télécharger » les textures internes : on passe par des <img>.
  (window as { createImageBitmap?: unknown }).createImageBitmap = undefined;
  const all = await Promise.all([epeeData, lamesData, lanceData, arcData, behemothData, vouivreData, armesData, armuresData, chevalData].map(unpack));
  for (const model of all) dress(model.scene);
  const [epee, lames, lance, arc, behemoth, vouivre, armes, armures, cheval] = all;
  const hunters = { epee, lames, lance, arc };
  const wardrobe = readWardrobe(Object.fromEntries(Object.entries(hunters).map(([id, x]) => [id, x.scene])), [armes.scene, armures.scene]);
  for (const [id, x] of Object.entries(hunters)) wear(x.scene, wardrobe, { weapon: id, worn: LEATHER });
  return { hunters, wardrobe, behemoth, vouivre, cheval };
}

/** Copie indépendante d'un modèle animé : deux joueurs peuvent porter la même arme, et chacune chauffe à part. */
export function cloneActor(root: THREE.Object3D): THREE.Object3D {
  const copy = clone(root);
  const materials = new Map<THREE.Material, THREE.Material>();
  copy.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const old = o.material as THREE.Material;
    if (!materials.has(old)) materials.set(old, old.clone());
    o.material = materials.get(old)!;
  });
  return copy;
}

/** Copie violette du chasseur, dessinée seulement là où quelque chose le cache. */
export function addGhost(root: THREE.Object3D): THREE.Mesh[] {
  const material = new THREE.MeshBasicMaterial({ color: 0x5fd4ff, depthFunc: THREE.GreaterDepth, depthWrite: false });
  material.onBeforeCompile = (shader) => { // une pointe de pied qui s'enfonce dans le sol n'est pas « cachée » : on la remonte
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vec4 above = modelMatrix * vec4(transformed, 1.0);
      above.y = max(above.y, 0.12);
      vec4 mvPosition = viewMatrix * above;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  const copies = copyMeshes(root, material);
  for (const copy of copies) {
    copy.renderOrder = 1; // après le décor et le monstre…
    for (const mesh of copy.parent!.children) if (!copies.includes(mesh as THREE.Mesh)) mesh.renderOrder = 2; // …mais avant le chasseur, pour qu'il ne se « cache » pas lui-même
  }
  return copies;
}

/** Double des maillages visibles d'un modèle, qui suit le même squelette avec une autre matière. */
function copyMeshes(root: THREE.Object3D, material: THREE.Material): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  root.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
  return meshes.map((mesh) => {
    let copy: THREE.Mesh;
    if (mesh instanceof THREE.SkinnedMesh) {
      const skinned = new THREE.SkinnedMesh(mesh.geometry, material);
      skinned.bind(mesh.skeleton, mesh.bindMatrix);
      copy = skinned;
    } else copy = new THREE.Mesh(mesh.geometry, material);
    copy.position.copy(mesh.position);
    copy.quaternion.copy(mesh.quaternion);
    copy.scale.copy(mesh.scale);
    copy.frustumCulled = false;
    mesh.parent?.add(copy);
    return copy;
  });
}

/** Ombre portée à la verticale : elle dit exactement où est un monstre en vol (celle du soleil tombe à côté). */
export function addDropShadow(root: THREE.Object3D): THREE.Mesh[] {
  const material = new THREE.MeshBasicMaterial({ color: 0x2c2729 });
  material.onBeforeCompile = (shader) => { // tous les points du modèle sont ramenés au ras du sol
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vec4 onGround = modelMatrix * vec4(transformed, 1.0);
      onGround.y = 0.06;
      vec4 mvPosition = viewMatrix * onGround;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  return copyMeshes(root, material);
}

/** Sol dallé, muret et piliers au bord. Rien au milieu : on doit pouvoir sprinter tout droit. Renvoie le soleil. */
export function buildArena(scene: THREE.Scene): THREE.DirectionalLight {
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(ARENA + 0.7, ARENA + 0.7, 1, 96), toon(0x55504a));
  floor.name = 'socle';
  floor.position.y = -0.5;
  floor.receiveShadow = true;
  scene.add(floor);

  // Les dalles sont une seule image posée au sol : vues de loin et de biais, des dalles en relief scintilleraient. Les anneaux et
  // les allées plus clairs servent de repères : sur un sol uniforme, on ne sent ni sa vitesse ni où l'on est.
  const SLAB = 2.4;
  const PX = 26; // points par dalle : à peu près un pixel du jeu
  const side = Math.ceil((2 * ARENA) / SLAB);
  const drawing = document.createElement('canvas');
  drawing.width = drawing.height = side * PX;
  const pen = drawing.getContext('2d')!;
  pen.fillStyle = '#3d3833';
  pen.fillRect(0, 0, side * PX, side * PX);
  const web = (color: number, k: number) => `#${new THREE.Color(color).multiplyScalar(k).getHexString()}`;
  for (let i = 0; i < side; i++) {
    for (let j = 0; j < side; j++) {
      const [x, z] = [i * SLAB - ARENA, j * SLAB - ARENA];
      const [cx, cz] = [x + SLAB / 2, z + SLAB / 2];
      const r = Math.hypot(cx, cz);
      const mark = r % 30 < 2.4 || (r > 8 && Math.min(Math.abs(cx), Math.abs(cz)) < 1.3);
      const shades = mark ? [0x7d7160, 0x786c5c, 0x827665] : [0x5d5750, 0x58534d, 0x625b52];
      const color = shades[Math.abs(Math.round(x * 7 + z * 13)) % 3];
      const [px, py] = [i * PX, j * PX];
      pen.fillStyle = web(color, 1);
      pen.fillRect(px + 1, py + 1, PX - 2, PX - 2);
      pen.fillStyle = web(color, 1.12); // arête éclairée
      pen.fillRect(px + 1, py + 1, PX - 2, 1);
      pen.fillRect(px + 1, py + 1, 1, PX - 2);
      const chip = Math.abs(Math.round(x * 31 + z * 57)); // quelques éclats dans la pierre
      pen.fillStyle = web(color, 0.88);
      for (let k = 0; k < chip % 4; k++) pen.fillRect(px + 4 + ((chip * (k + 3)) % (PX - 9)), py + 4 + ((chip * (k + 7)) % (PX - 9)), 2 + (chip % 3), 1);
    }
  }
  const paving = new THREE.CanvasTexture(drawing);
  Object.assign(paving, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.NearestFilter, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 16 });
  // Un disque : l'image est posée à plat, sans déformation.
  const ground = new THREE.CircleGeometry(ARENA + 0.6, 96).rotateX(-Math.PI / 2);
  const place = ground.getAttribute('position');
  const span = side * SLAB;
  ground.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: place.count }, (_, k) => [(place.getX(k) + ARENA) / span, 1 - (place.getZ(k) + ARENA) / span]).flat(), 2));
  const slabs = new THREE.Mesh(ground, toon(0xffffff, paving));
  slabs.name = 'sol';
  slabs.position.y = 0.01;
  slabs.receiveShadow = true;
  scene.add(slabs);
  buildHorizon(scene);

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(ARENA + 0.6, ARENA + 0.6, 1.4, 96, 1, true), toon(0x6d655b));
  (wall.material as THREE.MeshToonMaterial).side = THREE.DoubleSide;
  wall.name = 'muret';
  wall.position.y = 0.7;
  scene.add(wall);
  const count = Math.round((ARENA * 2 * Math.PI) / 12);
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.5) / count) * Math.PI * 2;
    const h = i % 3 === 0 ? 3 : 5.5;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, h, 8), toon(0x7a7166));
    pillar.position.set(Math.cos(a) * (ARENA + 0.6), h / 2, Math.sin(a) * (ARENA + 0.6));
    pillar.name = 'pilier';
    pillar.castShadow = pillar.receiveShadow = true;
    scene.add(pillar);
  }
  return addLights(scene);
}

/** Lumière du soir. Renvoie le soleil. */
export function addLights(scene: THREE.Scene): THREE.DirectionalLight {
  scene.add(new THREE.HemisphereLight(0xcdd6ff, 0x5a4030, 2.1));
  const sun = new THREE.DirectionalLight(0xffe2bd, 2.8);
  sun.position.copy(SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.set(3072, 3072);
  sun.shadow.normalBias = 0.08; // sans ça, les surfaces éclairées de biais se couvrent de petites rayures
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, far: 150 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  return sun;
}

/** Ce qu'on voit au loin : ciel du soir par bandes, plaine, tours en ruine, montagnes. Tout se fond dans la brume. */
export function buildHorizon(scene: THREE.Scene): void {
  const HAZE = 0xa9766a;
  scene.fog = new THREE.Fog(HAZE, 110, 620);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { low: { value: new THREE.Color(0xd9965f) }, mid: { value: new THREE.Color(0x7d5f7c) }, top: { value: new THREE.Color(0x262c4a) } },
    vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }', // toujours autour de la caméra
    fragmentShader: `uniform vec3 low, mid, top; varying vec3 way;
      void main() {
        float h = floor(clamp(normalize(way).y, 0.0, 1.0) * 22.0) / 22.0; // des bandes, comme le reste de l'image
        gl_FragColor = vec4(h < 0.23 ? mix(low, mid, h / 0.23) : mix(mid, top, min(1.0, (h - 0.23) / 0.5)), 1.0);
      }`,
  }));
  sky.name = 'ciel';
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  const plain = new THREE.Mesh(new THREE.RingGeometry(ARENA + 0.5, 900, 96, 1).rotateX(-Math.PI / 2), toon(0x4b4038));
  plain.name = 'plaine';
  plain.position.y = -0.3;
  scene.add(plain);

  const random = (() => { let seed = 11; return () => (seed = (seed * 16807) % 2147483647) / 2147483647; })(); // le même décor pour tous
  const many = (count: number, geometry: THREE.BufferGeometry, color: number, at: (m: THREE.Object3D, i: number) => void) => {
    const mesh = new THREE.InstancedMesh(geometry, toon(color), count);
    const spot = new THREE.Object3D();
    for (let i = 0; i < count; i++) { at(spot, i); spot.updateMatrix(); mesh.setMatrixAt(i, spot.matrix); }
    mesh.frustumCulled = false;
    mesh.name = 'lointain'; // montagnes et tours
    scene.add(mesh);
  };
  const around = (o: THREE.Object3D, a: number, r: number, y = 0) => { o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.rotation.set(0, random() * 6.3, 0); };
  for (const [count, radius, height, color] of [[46, 330, 46, 0x4a3c46], [40, 520, 100, 0x54465a]]) {
    many(count, new THREE.ConeGeometry(1, 1, 5), color, (o, i) => {
      const h = height * (0.55 + 0.9 * random());
      around(o, ((i + 0.6 * random()) / count) * 2 * Math.PI, radius * (0.93 + 0.2 * random()), h / 2 - 2);
      o.scale.set(h * (0.75 + 0.5 * random()), h, h * (0.75 + 0.5 * random()));
    });
  }
  many(18, new THREE.CylinderGeometry(0.86, 1, 1, 7), 0x5a5048, (o, i) => { // tours écroulées autour de l'arène
    const h = 9 + 20 * random();
    around(o, ((i + 0.7 * random()) / 18) * 2 * Math.PI, ARENA + 72 + 60 * random(), h / 2 - 1);
    o.rotation.z = (random() - 0.5) * 0.14;
    const w = 3.2 + 2.6 * random();
    o.scale.set(w, h, w);
  });
}

/** Les ombres ne sont calculées qu'autour d'un point : le soleil suit la caméra (par pas entiers, sinon elles tremblent). */
export function moveSun(sun: THREE.DirectionalLight, at: THREE.Vector3): void {
  sun.target.position.set(Math.round(at.x), 0, Math.round(at.z));
  sun.position.copy(sun.target.position).addScaledVector(SUN, 1.3);
}

/** Les règles avancent par pas de 1/60 s, l'écran à son rythme : entre deux pas, on dessine une place intermédiaire.
 *  k = 1 : la place exacte (toujours pour les règles). */
export const between = { k: 1 };
export function blend(out: THREE.Vector3, before: THREE.Vector3, now: THREE.Vector3): THREE.Vector3 {
  return between.k < 1 && before.distanceToSquared(now) < 4 ? out.lerpVectors(before, now, between.k) : out.copy(now); // plus loin : il a été déplacé d'un coup
}

/** Effets d'ambiance, à l'essai (ville.html). Sans eux, l'image est exactement celle d'avant. */
export interface Fx {
  glow: number; // force du halo autour de ce qui dépasse le blanc (lueurs)
  focus: number; // m : au-delà de cette distance, le lointain devient flou
  blur: number; // pixels du jeu, au plus
  edges: number; // 0 à 1 : bords assombris
}

export function createPixelRenderer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap; // ombres à bords nets, comme des pixels
  const target = new THREE.WebGLRenderTarget(480, 320, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  target.depthTexture = new THREE.DepthTexture(480, 320);
  const uniforms = {
    colorMap: { value: target.texture },
    depthMap: { value: target.depthTexture },
    texel: { value: new THREE.Vector2() },
    straight: { value: false }, // vue sans perspective (planche.ts)
    near: { value: 1 },
    far: { value: 2 },
    strength: { value: 1 },
  };
  // Contour : un pixel est assombri si son voisin est nettement plus PRÈS que lui. Le trait se pose donc autour de l'objet, jamais dessus :
  // une lame large d'un ou deux pixels garde sa couleur au lieu de disparaître. Sur une surface plate vue de biais, un voisin est
  // toujours plus près : on retire donc la pente, lue de l'autre côté du pixel (la profondeur de l'image est droite sur un plan).
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D colorMap, depthMap; uniform vec2 texel; uniform bool straight; uniform float near, far, strength; varying vec2 vUv;
      float at(vec2 shift) { return texture2D(depthMap, vUv + shift * texel).r; }
      float jump(float d, float a, float b) { return d - min(a, b) - max(0.0, max(a, b) - d); }
      float metre(float d) { return near * far / (far - d * (far - near)); }
      void main() {
        float d = texture2D(depthMap, vUv).r;
        vec4 side = vec4(at(vec2(1.0, 0.0)), at(vec2(-1.0, 0.0)), at(vec2(0.0, 1.0)), at(vec2(0.0, -1.0)));
        float gap = max(jump(d, side.x, side.y), jump(d, side.z, side.w));
        float z = straight ? 0.0 : metre(min(min(side.x, side.y), min(side.z, side.w))); // distance de l'objet qui dépasse, pas du fond
        float metres = straight ? gap * (far - near) : gap * z * metre(d) * (far - near) / (near * far);
        vec3 color = texture2D(colorMap, vUv).rgb;
        if (metres > 0.3 + 0.006 * z) color *= 1.0 - 0.85 * strength * clamp(1.6 - z / 160.0, 0.0, 1.0); // au loin, les traits s'effacent
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  const screen = new THREE.Scene();
  screen.add(quad);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // Effets : la scène est alors gardée en « grande plage » (une lueur peut dépasser le blanc), puis composée. Le halo est calculé
  // quatre fois plus petit, flouté en deux passes (en large puis en haut) : peu coûteux.
  const wide = (w: number, h: number, filter: THREE.MagnificationTextureFilter) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: filter, magFilter: filter });
  let extra: ReturnType<typeof makeEffects> | null = null;
  function makeEffects() {
    const [w, h] = [target.width, target.height];
    const raw = wide(w, h, THREE.NearestFilter);
    raw.depthTexture = new THREE.DepthTexture(w, h);
    const inked = wide(w, h, THREE.NearestFilter);
    const small = [0, 1].map(() => wide(Math.ceil(w / 4), Math.ceil(h / 4), THREE.LinearFilter));
    const pass = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string) =>
      new THREE.ShaderMaterial({ uniforms, fragmentShader, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }' });
    const bright = pass({ map: { value: inked.texture }, texel: uniforms.texel }, `
      uniform sampler2D map; uniform vec2 texel; varying vec2 vUv;
      void main() {
        vec3 sum = vec3(0.0);
        for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) {
          vec3 c = texture2D(map, vUv + (vec2(float(x), float(y)) - 1.5) * texel).rgb;
          float top = max(c.r, max(c.g, c.b));
          sum += c * max(0.0, top - 1.05) / max(top, 0.001);
        }
        gl_FragColor = vec4(sum / 16.0, 1.0);
      }`);
    const soften = pass({ map: { value: null }, step: { value: new THREE.Vector2() } }, `
      uniform sampler2D map; uniform vec2 step; varying vec2 vUv;
      void main() {
        vec3 sum = vec3(0.0); float total = 0.0;
        for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.0); sum += k * texture2D(map, vUv + step * float(i)).rgb; total += k; }
        gl_FragColor = vec4(sum / total, 1.0);
      }`);
    const mix = pass({ map: { value: inked.texture }, halo: { value: small[0].texture }, depthMap: { value: raw.depthTexture }, texel: uniforms.texel,
      near: uniforms.near, far: uniforms.far, glow: { value: 0 }, focus: { value: 0 }, blur: { value: 0 }, edges: { value: 0 } }, `
      uniform sampler2D map, halo, depthMap; uniform vec2 texel; uniform float near, far, glow, focus, blur, edges; varying vec2 vUv;
      void main() {
        float d = texture2D(depthMap, vUv).r;
        float metres = near * far / (far - d * (far - near));
        float radius = blur * smoothstep(focus, focus * 1.9, metres);
        vec3 color = texture2D(map, vUv).rgb;
        if (radius > 0.35) {
          for (int i = 1; i <= 12; i++) { float a = float(i) * 2.399; color += texture2D(map, vUv + vec2(cos(a), sin(a)) * sqrt(float(i) / 12.0) * radius * texel).rgb; }
          color /= 13.0;
        }
        color += glow * texture2D(halo, vUv).rgb;
        color *= 1.0 - edges * smoothstep(0.35, 0.8, length(vUv - 0.5));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`);
    const stage = (material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => {
      quad.material = material;
      renderer.setRenderTarget(to);
      renderer.render(screen, flat);
    };
    return {
      render(scene: THREE.Scene, camera: THREE.Camera, fx: Fx) {
        const outlined = quad.material;
        renderer.setRenderTarget(raw);
        renderer.render(scene, camera);
        uniforms.colorMap.value = raw.texture;
        uniforms.depthMap.value = raw.depthTexture!;
        stage(outlined, inked);
        stage(bright, small[0]);
        soften.uniforms.map.value = small[0].texture;
        soften.uniforms.step.value.set(1 / small[0].width, 0);
        stage(soften, small[1]);
        soften.uniforms.map.value = small[1].texture;
        soften.uniforms.step.value.set(0, 1 / small[0].height);
        stage(soften, small[0]);
        for (const key of ['glow', 'focus', 'blur', 'edges'] as const) mix.uniforms[key].value = fx[key];
        stage(mix, null);
        quad.material = outlined;
        uniforms.colorMap.value = target.texture;
        uniforms.depthMap.value = target.depthTexture!;
      },
      dispose() { for (const t of [raw, inked, ...small]) t.dispose(); },
    };
  }
  return {
    resize(width: number, height = Math.round((width * 2) / 3)) {
      extra?.dispose();
      extra = null;
      renderer.setSize(width, height, false);
      target.setSize(width, height);
      uniforms.texel.value.set(1 / width, 1 / height);
    },
    render(scene: THREE.Scene, camera: THREE.PerspectiveCamera | THREE.OrthographicCamera, outline: boolean, fx?: Fx) {
      uniforms.straight.value = camera instanceof THREE.OrthographicCamera;
      uniforms.near.value = camera.near;
      uniforms.far.value = camera.far;
      uniforms.strength.value = outline ? 1 : 0;
      if (fx) return (extra ??= makeEffects()).render(scene, camera, fx);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(screen, flat);
    },
  };
}
