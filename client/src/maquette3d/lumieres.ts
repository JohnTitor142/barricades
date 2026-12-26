// Le rendu « toon » de three.js éclaire aussi un peu les faces qui tournent le dos à la lumière : le feu de la forge rougissait le
// dessus de l'auvent. On coupe cela pour les seules lumières locales (le soleil garde son rendu d'avant).
import * as THREE from 'three';

const read = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
const chunk = THREE.ShaderChunk.lights_fragment_begin;
if (!chunk.includes(read)) throw new Error('three.js a changé : revoir la coupure des lumières locales (lumieres.ts)');
THREE.ShaderChunk.lights_fragment_begin = chunk.replace(read, `${read}\n\t\tdirectLight.color *= smoothstep( -0.05, 0.1, dot( geometryNormal, directLight.direction ) );`);
