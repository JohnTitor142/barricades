// Décor, modèles et rendu « pixel art » : image calculée petite puis agrandie, aplats de couleur, contours.
// Tous les modèles sont les nôtres (tools/blender/).
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { ARENA } from '../../../shared/src/boss.ts';
import epeeData from './assets/chasseur.glb?gz';
import lamesData from './assets/lames.glb?gz';
import lanceData from './assets/lance.glb?gz';
import behemothData from './assets/behemoth.glb?gz';
import vouivreData from './assets/vouivre.glb?gz';
import longData from './assets/long.glb?gz';

const SUN = new THREE.Vector3(-24, 48, 20);

// Aplats : 4 niveaux de lumière au lieu d'un dégradé.
const ramp = new THREE.DataTexture(new Uint8Array([70, 120, 185, 255]), 4, 1, THREE.RedFormat);
ramp.needsUpdate = true;

export const toon = (color: number, map: THREE.Texture | null = null) => new THREE.MeshToonMaterial({ color, map, gradientMap: ramp });

async function load(base64: string): Promise<GLTF> {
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
  const all = await Promise.all([epeeData, lamesData, lanceData, behemothData, vouivreData, longData].map(load));
  for (const model of all) dress(model.scene);
  const [epee, lames, lance, behemoth, vouivre, long] = all;
  return { hunters: { epee, lames, lance }, behemoth, vouivre, long: long.scene }; // le Long est encore immobile : il donne l'échelle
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
  floor.position.y = -0.5;
  floor.receiveShadow = true;
  scene.add(floor);

  // Une dalle dessinée des milliers de fois en un seul ordre (« instances »). Les anneaux et les allées plus clairs
  // servent de repères : sur un sol uniforme, on ne sent ni sa vitesse ni où l'on est.
  const cells: { x: number; z: number; color: number }[] = [];
  for (let x = -ARENA; x < ARENA; x += 2.4) {
    for (let z = -ARENA; z < ARENA; z += 2.4) {
      const [cx, cz] = [x + 1.2, z + 1.2];
      const r = Math.hypot(cx, cz);
      if (r > ARENA - 1.8) continue;
      const mark = r % 30 < 2.4 || (r > 8 && Math.min(Math.abs(cx), Math.abs(cz)) < 1.3);
      const shades = mark ? [0x7d7160, 0x786c5c, 0x827665] : [0x5d5750, 0x58534d, 0x625b52];
      cells.push({ x: cx, z: cz, color: shades[Math.abs(Math.round(x * 7 + z * 13)) % 3] });
    }
  }
  const slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(2.25, 0.1, 2.25), toon(0xffffff), cells.length);
  cells.forEach((c, i) => {
    slabs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(c.x, -0.04, c.z));
    slabs.setColorAt(i, new THREE.Color(c.color));
  });
  slabs.receiveShadow = true;
  scene.add(slabs);

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(ARENA + 0.6, ARENA + 0.6, 1.4, 96, 1, true), toon(0x6d655b));
  (wall.material as THREE.MeshToonMaterial).side = THREE.DoubleSide;
  wall.position.y = 0.7;
  scene.add(wall);
  const count = Math.round((ARENA * 2 * Math.PI) / 12);
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.5) / count) * Math.PI * 2;
    const h = i % 3 === 0 ? 3 : 5.5;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, h, 8), toon(0x7a7166));
    pillar.position.set(Math.cos(a) * (ARENA + 0.6), h / 2, Math.sin(a) * (ARENA + 0.6));
    pillar.castShadow = pillar.receiveShadow = true;
    scene.add(pillar);
  }
  scene.add(new THREE.HemisphereLight(0xcdd6ff, 0x5a4030, 2.1));
  const sun = new THREE.DirectionalLight(0xffe2bd, 2.8);
  sun.position.copy(SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.08; // sans ça, les surfaces éclairées de biais se couvrent de petites rayures
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, far: 110 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  return sun;
}

/** Les ombres ne sont calculées qu'autour d'un point : le soleil suit la caméra (par pas entiers, sinon elles tremblent). */
export function moveSun(sun: THREE.DirectionalLight, at: THREE.Vector3): void {
  sun.target.position.set(Math.round(at.x), 0, Math.round(at.z));
  sun.position.copy(sun.target.position).add(SUN);
}

/** Les règles avancent par pas de 1/60 s, l'écran à son rythme : entre deux pas, on dessine une place intermédiaire.
 *  k = 1 : la place exacte (toujours pour les règles). */
export const between = { k: 1 };
export function blend(out: THREE.Vector3, before: THREE.Vector3, now: THREE.Vector3): THREE.Vector3 {
  return between.k < 1 && before.distanceToSquared(now) < 4 ? out.lerpVectors(before, now, between.k) : out.copy(now); // plus loin : il a été déplacé d'un coup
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
    threshold: { value: 0 },
    strength: { value: 1 },
  };
  // Contour : un pixel est assombri si son voisin est nettement plus loin que lui.
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D colorMap, depthMap; uniform vec2 texel; uniform float threshold, strength; varying vec2 vUv;
      void main() {
        float d = texture2D(depthMap, vUv).r;
        float far = max(max(texture2D(depthMap, vUv + vec2(texel.x, 0.0)).r, texture2D(depthMap, vUv - vec2(texel.x, 0.0)).r),
                        max(texture2D(depthMap, vUv + vec2(0.0, texel.y)).r, texture2D(depthMap, vUv - vec2(0.0, texel.y)).r));
        vec3 color = texture2D(colorMap, vUv).rgb;
        if (far - d > threshold) color *= 1.0 - 0.85 * strength;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  const screen = new THREE.Scene();
  screen.add(quad);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    resize(width: number, height = Math.round((width * 2) / 3)) {
      renderer.setSize(width, height, false);
      target.setSize(width, height);
      uniforms.texel.value.set(1 / width, 1 / height);
    },
    render(scene: THREE.Scene, camera: THREE.OrthographicCamera, outline: boolean) {
      uniforms.threshold.value = 0.45 / (camera.far - camera.near);
      uniforms.strength.value = outline ? 1 : 0;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(screen, flat);
    },
  };
}
