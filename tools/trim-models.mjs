// Réduit les modèles KayKit (CC0) aux animations utiles à la maquette 3D.
// node tools/trim-models.mjs <Knight.glb>
import { NodeIO } from '@gltf-transform/core';
import { prune, resample, unpartition } from '@gltf-transform/functions';

const OUT = 'client/src/maquette3d/assets';
const [knight] = process.argv.slice(2);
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
await trim(knight, 'knight', ['Idle', '2H_Melee_Idle', 'Running_A', 'Dodge_Forward', 'Hit_A', 'Death_A',
  '2H_Melee_Attack_Slice', '1H_Melee_Attack_Slice_Diagonal', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Spin']);
