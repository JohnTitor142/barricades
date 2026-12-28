---
name: threejs-geometry
description: "Formes 3D construites par le code Three.js du jeu Barricades : BufferGeometry, InstancedMesh, mergeGeometries, UV, traînées, projectiles, particules, éléments de décor répétés. À utiliser avant d'ajouter un décor, un objet, un effet en volume ou des dizaines de copies d'une forme, ou quand des copies ne s'affichent pas, disparaissent, gardent une mauvaise couleur ou qu'une fusion de formes échoue. Pas pour les modèles fabriqués dans Blender."
---

# Formes construites par le code (three.js r188)

## Dans ce jeu
- Personnages, armes et monstres : Blender (`tools/blender/`). Par le code : décors (`decors.ts`, `ville/decor.ts`), effets (`volumes.ts`, `feu.ts`, `fleches.ts`, `traine.ts`).
- Beaucoup d'objets pareils : reprendre `many` (`kit` dans `decors.ts`) ou `pool` (`volumes.ts`), pas une boucle de `new THREE.Mesh`.
- Décor d'arène : rien de haut près du bord, rien au-dessus de 14 cm sur le sol de jeu, qui est PLAT dans les règles (docs/GRAPHISMES.md). Ce qui bloque vraiment un joueur se déclare dans `shared/`.
- Hasard des décors : la graine de `kit`, pas `Math.random()`, pour que tous les joueurs voient le même.

## Choisir
| Besoin | Outil |
|---|---|
| Même forme, beaucoup de copies | `InstancedMesh` |
| Formes différentes, immobiles, même matière | `mergeGeometries` |
| Forme qui change à chaque image | `BufferGeometry` de taille fixe, `DynamicDrawUsage`, `setDrawRange` |

## `InstancedMesh`
- Après une série de `setMatrixAt` : `instanceMatrix.needsUpdate = true`. Après `setColorAt` : `instanceColor.needsUpdate = true`.
- Appeler `setColorAt` une fois AVANT le premier dessin, sinon le shader est recompilé au premier `setColorAt` : une saccade en jeu.
- `mesh.count` = nombre dessiné. Ne pas dépasser la taille donnée au départ.
- Copies qui disparaissent quand la caméra tourne : boîte englobante périmée. Le jeu met `frustumCulled = false` ; sinon `computeBoundingSphere()` après déplacement.

## `mergeGeometries`
- `import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'` (`mergeBufferGeometries` n'existe plus).
- Renvoie `null` si les formes n'ont pas les mêmes attributs, ou si certaines ont un index et d'autres non : `toNonIndexed()` pour les accorder.
- Appliquer place, rotation et taille à chaque forme avant de fusionner (`applyMatrix4`).

## Autres pièges
- Valeurs changées dans un attribut : `attribute.needsUpdate = true`.
- Couleurs en octets : troisième argument `true` (`new THREE.BufferAttribute(octets, 3, true)`), sinon tout est blanc.
- `LineBasicMaterial.linewidth` est ignoré : une ligne fait 1 pixel. Pour un trait épais, une bande de triangles, comme `traine.ts`.
- `CapsuleGeometry` : paramètre `height`, plus `length`.
- Tourner autour d'un autre point que l'origine : `mesh.pivot = new THREE.Vector3(…)`.
- Forme jetable : `geometry.dispose()` et `material.dispose()` quand elle part, sauf si elles sont partagées.
