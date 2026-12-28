---
name: threejs-lighting
description: "Lumières et ombres Three.js du jeu Barricades : PointLight, soleil, HemisphereLight, contre-jour, lueurs, ombres portées, ambiances du bourg et des arènes. À utiliser avant d'ajouter ou de régler une lumière, une torche, une lanterne ou l'ambiance d'un lieu, ou quand une scène est trop sombre, qu'une lumière n'éclaire rien, traverse un mur, ou qu'une ombre manque, scintille ou se couvre de rayures."
---

# Lumières et ombres (three.js r188)

## Dans ce jeu
- Tout est en `MeshToonMaterial`, 4 niveaux de lumière : créer les matières avec `toon()` (`scene.ts`). Conséquence : `scene.environment`, les cartes HDR et `RectAreaLight` **n'éclairent rien** ici.
- Base : `addLights` (ciel et soleil, `scene.ts`). Combat : `client/src/maquette3d/ambiance.ts`. Bourg : `client/src/ville/ambiance.ts`.
- **Nombre de lumières fixe** : 3 en combat, 8 au bourg, données aux flammes les plus proches. Ajouter, retirer une lumière ou basculer son `castShadow` recompile toutes les matières éclairées : une saccade en plein combat. Pour éteindre, `intensity = 0`.
- Les lumières locales n'ont pas d'ombre et traversent les murs ; `lumieres.ts` coupe leur effet sur les faces qui tournent le dos.
- La LECTURE d'abord : décor assombri, acteurs clairs. Une lueur ne doit pas ressembler à un signal d'attaque.

## Régler une lumière
- Soleil et ciel : `intensity` est un simple multiplicateur, sans distance.
- `PointLight` : l'effet baisse avec la distance. `decay` vaut 2 par défaut, le jeu utilise 1,4 ; `distance` est la portée où elle s'éteint. Ordres de grandeur du jeu : lanterne 15 (portée 11), foyer 42 (portée 16).
- `light.layers` ne limite pas une lumière à certains objets : elle s'éteint pour tout le monde.
- Un soleil dont on déplace `target` : ajouter aussi `sun.target` à la scène, sinon elle reste à l'origine.

## Ombres
- Trois interrupteurs : `renderer.shadowMap.enabled`, `light.castShadow`, puis `castShadow` / `receiveShadow` sur les objets.
- `BasicShadowMap` est voulu (bords nets) ; `shadow.radius` n'y fait rien. `PCFSoftShadowMap` n'existe plus en pratique.
- **Ombre absente** : l'objet est hors du cadre `sun.shadow.camera` (±52 m ici, il suit la caméra par `moveSun`). Après un changement : `updateProjectionMatrix()`.
- **Rayures** : monter un peu `shadow.normalBias` (0,08 ici), puis un `shadow.bias` négatif très petit. Trop, et l'ombre se décolle des pieds.
- **Tremblement** : le soleil doit avancer par pas entiers (`moveSun`).
- Une `PointLight` avec ombre redessine la scène jusqu'à six fois : ne pas le faire en combat.

## Vérifier
Captures avant et après au même endroit : `node tools/ville.mjs <dossier>` au bourg, `node tools/effets.mjs captures <monstre>` en combat. Le coût se mesure sur une vraie machine, pas ici (sans carte graphique).
