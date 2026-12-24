// Décor, modèles et rendu « pixel art » : image calculée petite puis agrandie, aplats de couleur, contours.
// Modèles : KayKit (CC0), voir assets/LICENSE-KayKit.txt.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import knightUrl from './assets/knight.glb?inline';
import skeletonUrl from './assets/skeleton.glb?inline';
import axeUrl from './assets/axe.glb?inline';

export const ARENA = 17;

// Aplats : 4 niveaux de lumière au lieu d'un dégradé.
const ramp = new THREE.DataTexture(new Uint8Array([70, 120, 185, 255]), 4, 1, THREE.RedFormat);
ramp.needsUpdate = true;

export const toon = (color: number, map: THREE.Texture | null = null) => new THREE.MeshToonMaterial({ color, map, gradientMap: ramp });

async function load(dataUrl: string): Promise<GLTF> {
  const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  return new GLTFLoader().parseAsync(bytes.buffer, '');
}

function dress(root: THREE.Object3D, tint: number): void {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const old = o.material as THREE.MeshStandardMaterial;
    o.material = toon(tint, old.map);
    o.castShadow = true;
    o.frustumCulled = false; // les boîtes englobantes d'un squelette animé sont fausses
  });
}

export async function loadActors() {
  // Une page publiée n'a pas le droit de « télécharger » les textures internes : on passe par des <img>.
  (window as { createImageBitmap?: unknown }).createImageBitmap = undefined;
  const [knight, skeleton, axe] = await Promise.all([load(knightUrl), load(skeletonUrl), load(axeUrl)]);
  // Le modèle du chevalier contient toutes ses armes : on n'en garde qu'une et un bouclier.
  for (const name of ['1H_Sword_Offhand', 'Badge_Shield', 'Rectangle_Shield', 'Spike_Shield', '2H_Sword']) {
    const o = knight.scene.getObjectByName(name);
    if (o) o.visible = false;
  }
  const hand = skeleton.scene.getObjectByName('handslot.r') ?? skeleton.scene.getObjectByName('handslotr');
  if (!hand) throw new Error('main droite du squelette introuvable');
  const weapon = axe.scene;
  const box = new THREE.Box3().setFromObject(weapon); // mesurée avant de la mettre en main : repère de la hache
  const tip = new THREE.Object3D(); // bout de la hache : sert à trouver le moment de la frappe et la portée
  tip.position.set((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
  weapon.add(tip);
  hand.add(weapon);
  dress(knight.scene, 0xffffff);
  dress(skeleton.scene, 0xd9cdbd);
  return { knight, skeleton, tip };
}

/** Copie violette du chevalier, dessinée seulement là où quelque chose le cache. */
export function addGhost(root: THREE.Object3D): THREE.Mesh[] {
  const material = new THREE.MeshBasicMaterial({ color: 0x5fd4ff, depthFunc: THREE.GreaterDepth, depthWrite: false });
  const meshes: THREE.Mesh[] = [];
  root.traverse((o) => { if (o instanceof THREE.Mesh && o.visible) meshes.push(o); });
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
    copy.renderOrder = 1; // après le décor et le monstre…
    mesh.renderOrder = 2; // …mais avant le chevalier, pour qu'il ne se « cache » pas lui-même
    mesh.parent?.add(copy);
    return copy;
  });
}

export function buildArena(scene: THREE.Scene): void {
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(ARENA, ARENA, 1, 48), toon(0x55504a));
  floor.position.y = -0.5;
  floor.receiveShadow = true;
  scene.add(floor);
  for (let x = -ARENA; x < ARENA; x += 2.4) {
    for (let z = -ARENA; z < ARENA; z += 2.4) {
      if (Math.hypot(x + 1.2, z + 1.2) > ARENA - 1.8) continue;
      const shade = [0x5d5750, 0x58534d, 0x625b52][Math.abs(Math.round(x * 7 + z * 13)) % 3];
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.1, 2.25), toon(shade));
      slab.position.set(x + 1.2, -0.04, z + 1.2);
      slab.receiveShadow = true;
      scene.add(slab);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const h = i % 3 === 0 ? 3 : 5.5;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, h, 8), toon(0x7a7166));
    pillar.position.set(Math.cos(a) * (ARENA - 2.5), h / 2, Math.sin(a) * (ARENA - 2.5));
    pillar.castShadow = pillar.receiveShadow = true;
    scene.add(pillar);
  }
  scene.add(new THREE.HemisphereLight(0xcdd6ff, 0x5a4030, 2.1));
  const sun = new THREE.DirectionalLight(0xffe2bd, 2.8);
  sun.position.set(-12, 24, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 70 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun);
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
    resize(width: number) {
      const height = Math.round((width * 2) / 3);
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
