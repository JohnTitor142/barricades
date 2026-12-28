---
name: threejs-shaders
description: "Shaders GLSL et effets d'image Three.js du jeu Barricades : ShaderMaterial, onBeforeCompile, ShaderChunk, rendu pixel art, contours, halo (bloom), bords assombris, étalonnage des couleurs, dissolution, traînées lumineuses. À utiliser avant de créer ou modifier un effet visuel dessiné par la carte graphique, une passe de rendu dans scene.ts, ou quand un shader ne compile pas, sort noir, trop sombre ou délavé."
---

# Shaders et effets d'image (three.js r188)

## Dans ce jeu
- Rendu : `WebGLRenderer` et GLSL. **Pas de WebGPU ni de TSL** (`three/webgpu`, `three/tsl`) : `ShaderMaterial` et `onBeforeCompile` n'y marchent pas.
- **Pas d'`EffectComposer`** : la chaîne maison est `createPixelRenderer` (`client/src/maquette3d/scene.ts`) : scène en petit, contours lus dans la profondeur, halo au quart de la taille, puis mélange. Un nouvel effet d'image est une passe de plus dans `makeEffects`, ou quelques lignes dans `mix`.
- Un effet ne doit jamais masquer une attaque. Pas de flou au lointain : retiré à la demande de l'utilisateur (docs/GRAPHISMES.md).
- Le halo ramasse ce qui dépasse le blanc (seuil 1,05) : pour faire briller, monter `emissiveIntensity` au-dessus de 1.
- Agrandissement sans lissage (`NearestFilter`) : garder ce choix pour les textures et les cibles, sauf les images floues du halo.

## Couleurs : la cause habituelle d'un rendu trop sombre
- `THREE.Color(0x…)` passe en valeurs linéaires. Le shader travaille en linéaire et la conversion pour l'écran se fait UNE fois, à la dernière passe, par `#include <colorspace_fragment>` en fin de `main`.
- Ici, seules les passes finales (`quad`, `mix`) l'ont. Un matériau dessiné dans la scène va dans une cible intermédiaire : l'include y serait sans effet.
- Image de couleur (canvas, dessin) : `texture.colorSpace = THREE.SRGBColorSpace`. Donnée (rampe, bruit, masque) : ne rien mettre.

## Écrire un `ShaderMaterial`
- Compilé en GLSL ES 3.00 ; `texture2D`, `varying`, `attribute`, `gl_FragColor` restent acceptés. Ne pas fixer `glslVersion`, ne pas écrire de ligne `#extension`.
- Déjà déclarés : matrices, `cameraPosition`, `position`, `normal`, `uv`. Les redéclarer est une erreur. Tout autre attribut se déclare.
- `material.opacity` n'arrive pas au shader : passer un uniform et `transparent: true`.
- Sur un `InstancedMesh`, multiplier soi-même : `projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0)`.
- Changer une valeur : `material.uniforms.x.value = …`, sans recompiler.
- Points déplacés dans le shader : `frustumCulled = false`, la boîte englobante l'ignore.
- `MultiplyBlending` et `SubtractiveBlending` exigent `premultipliedAlpha: true`.

## Modifier un matériau existant (`onBeforeCompile`)
- Points d'accroche : `begin_vertex` (`transformed`), `beginnormal_vertex`, `project_vertex` ; `color_fragment` (`diffuseColor`), `opaque_fragment` (écrit `gl_FragColor`), `fog_fragment`. `output_fragment` n'existe plus.
- **Programme partagé** : three.js reconnaît une variante au TEXTE de la fonction. Deux matériaux dont la même fonction capture des valeurs différentes reçoivent le même shader : définir `customProgramCacheKey`, ou passer par un uniform.
- `replace` ne dit rien si le texte cherché a disparu : vérifier et lever une erreur, comme `lumieres.ts`.
- Modifier `THREE.ShaderChunk` touche tous les matériaux du jeu : à éviter, et seulement avant la première compilation.

## Vérifier
Une erreur de compilation s'affiche dans la console, lignes numérotées. Puis `node tools/effets.mjs captures <monstre>` et regarder les images, effets allumés et coupés (touche V).
