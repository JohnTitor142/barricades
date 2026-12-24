// Préparations écrites par nous, ajoutées PAR-DESSUS les animations du modèle : on oriente quelques os.
// Directions dans le repère du monstre : x vers sa gauche, y vers le haut, z vers l'avant.
import * as THREE from 'three';

type Dir = [number, number, number];
export type Windup = {
  lean: number; // buste penché en avant (radians, négatif = cambré en arrière)
  twist: number; // buste tourné (radians, négatif = vers sa droite)
  squash: number; // 0 = debout, 0.3 = tassé de 30 %
  armR?: [Dir, Dir]; // bras puis avant-bras
  armL?: [Dir, Dir];
};

export const WINDUPS: Record<string, Windup> = {
  chop: { lean: -0.3, twist: -0.25, squash: -0.08, armR: [[-0.8, 0.7, 0.2], [-0.3, 1, 0]], armL: [[0.2, 1, 0.3], [-0.6, 0.8, 0]] },
  slice: { lean: 0.1, twist: -1.0, squash: 0.08, armR: [[-0.8, 0.3, -0.5], [-0.7, 0.3, -0.7]], armL: [[-0.4, 0.1, 0.9], [-1, 0.1, 0.3]] },
  spin: { lean: 0.45, twist: -0.6, squash: 0.18, armR: [[-1, 0, -0.1], [-1, 0, 0]], armL: [[1, 0, -0.1], [1, 0, 0]] },
  leap: { lean: 0.55, twist: 0, squash: 0.32, armR: [[-0.5, -0.3, -0.8], [-0.3, -0.2, -0.9]], armL: [[0.5, -0.3, -0.8], [0.3, -0.2, -0.9]] },
};

export function createPoser(root: THREE.Object3D) {
  // GLTFLoader retire les points des noms d'os (« upperarm.r » devient « upperarmr »).
  const bone = (name: string) => {
    const o = root.getObjectByName(name.replace('.', '')) ?? root.getObjectByName(name);
    if (!o) throw new Error(`os absent : ${name}`);
    return o;
  };
  const chest = bone('chest');
  const arms = (['r', 'l'] as const).map((side) => ({ side, upper: bone(`upperarm.${side}`), lower: bone(`lowerarm.${side}`), hand: bone(`wrist.${side}`) }));
  const touched = [chest, ...arms.flatMap((a) => [a.upper, a.lower])];
  const saved = new Map<THREE.Object3D, THREE.Quaternion>();

  // Tourne un os d'une rotation exprimée dans le repère du monde.
  const rotateWorld = (o: THREE.Object3D, rotation: THREE.Quaternion) => {
    const parent = o.parent!.getWorldQuaternion(new THREE.Quaternion());
    o.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
    o.updateMatrixWorld(true);
  };
  const aim = (from: THREE.Object3D, to: THREE.Object3D, dir: Dir, k: number) => {
    const current = to.getWorldPosition(new THREE.Vector3()).sub(from.getWorldPosition(new THREE.Vector3())).normalize();
    const wanted = new THREE.Vector3(...dir).normalize().applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
    const full = new THREE.Quaternion().setFromUnitVectors(current, wanted);
    rotateWorld(from, new THREE.Quaternion().slerp(full, k));
  };

  return {
    /** À appeler avant d'avancer l'animation : annule la retouche de l'image précédente. */
    restore() {
      for (const [o, q] of saved) o.quaternion.copy(q);
      saved.clear();
    },
    /** À appeler après : applique la préparation avec une force k de 0 à 1. */
    apply(windup: Windup, k: number) {
      for (const o of touched) saved.set(o, o.quaternion.clone());
      if (k <= 0) return;
      root.updateMatrixWorld(true);
      const facing = root.getWorldQuaternion(new THREE.Quaternion());
      const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(windup.lean * k, windup.twist * k, 0, 'YXZ'));
      rotateWorld(chest, facing.clone().multiply(turn).multiply(facing.clone().invert()));
      for (const a of arms) {
        const dirs = a.side === 'r' ? windup.armR : windup.armL;
        if (!dirs) continue;
        aim(a.upper, a.lower, dirs[0], k);
        aim(a.lower, a.hand, dirs[1], k);
      }
    },
  };
}
