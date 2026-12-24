// Réduit les modèles KayKit (CC0) aux animations utiles à la maquette 3D.
// node tools/trim-models.mjs <Knight.glb> <Skeleton_Warrior.glb> <Skeleton_Axe.gltf>
import { NodeIO } from '@gltf-transform/core';
import { prune, resample, unpartition } from '@gltf-transform/functions';

const OUT = 'client/src/maquette3d/assets';
const [knight, skeleton, axe] = process.argv.slice(2);
const io = new NodeIO();
async function trim(src, name, keep) {
  const doc = await io.read(src);
  for (const anim of doc.getRoot().listAnimations()) {
    if (keep.includes(anim.getName())) continue;
    for (const c of anim.listChannels()) c.dispose();
    for (const s of anim.listSamplers()) s.dispose();
    anim.dispose();
  }
  await doc.transform(resample(), prune(), unpartition());
  await io.write(`${OUT}/${name}.glb`, doc);
}
await trim(knight, 'knight', ['Idle', 'Running_A', 'Dodge_Forward', '1H_Melee_Attack_Slice_Horizontal', 'Hit_A']);
await trim(skeleton, 'skeleton', ['Idle_Combat', 'Walking_D_Skeletons', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', '2H_Melee_Attack_Spin', '1H_Melee_Attack_Jump_Chop']);
await trim(axe, 'axe', []);
