---
name: threejs-performance
description: "Fluidité et mémoire du rendu Three.js du jeu Barricades : images par seconde, saccades, draw calls, textures, dispose, compilation des shaders, téléphone qui peine. À utiliser quand le jeu rame, saccade, chauffe, fige au premier coup ou au lancement d'un combat, grossit en mémoire après plusieurs parties, ou avant d'ajouter un décor ou un effet coûteux. Pas pour la vitesse du serveur ni celle des tests."
---

# Fluidité et mémoire (three.js r188)

## Dans ce jeu
- **Mesurer avant de changer.** Le Chromium d'ici n'a pas de carte graphique : ses images par seconde comparent un avant et un après, elles ne disent RIEN de la fluidité chez les joueurs. Pour cela, demander à l'utilisateur le compteur d'images/s sur sa machine.
- Le jeu calcule déjà l'image en petit et grossit les pixels sur un téléphone lent (`frame` dans `main.ts`). Ne pas toucher à `setPixelRatio`.
- Ne pas remplacer la boucle `requestAnimationFrame` de `main.ts` : elle règle les pas de 1/60 s et l'arrêt à l'impact.
- Un gain ne doit rien enlever à la lecture des attaques.

## Chercher la cause
| Ce qu'on voit | Piste |
|---|---|
| Une saccade, une seule fois | shader compilé à ce moment, texture envoyée pour la première fois |
| Saccade quand une lumière apparaît | nombre de lumières changé (voir `threejs-lighting`) |
| Lent tout le temps, mieux en petite image | trop de travail par pixel : lumières locales, transparences superposées, passes |
| Lent tout le temps, pareil en petite image | trop d'appels de dessin, ombres, ou calcul en JavaScript |
| De pire en pire | objets jamais libérés, ou listes qui grandissent |

## Compter
- Travail du processeur : `performance.now()` autour de la partie suspecte, en moyenne sur une seconde.
- `renderer.info.render.calls` se remet à zéro à CHAQUE `render()`. Ici une image en fait plusieurs (scène, contours, halo) : lu à la fin, il ne montre que la dernière passe, un rectangle. Mettre `renderer.info.autoReset = false` et appeler `renderer.info.reset()` une fois par image.
- `renderer.info.memory.geometries` et `.textures` : à relever avant et après plusieurs combats. S'ils montent sans redescendre, il y a une fuite.

## Réduire
- **Appels de dessin** : un par objet et par matière, plus un par objet qui porte une ombre. Copies en `InstancedMesh`, formes fixes fusionnées (`threejs-geometry`). Matière transparente en `DoubleSide` : dessinée deux fois, `forceSinglePass: true` l'évite.
- **Ombres** : `castShadow` seulement sur ce dont l'ombre se voit.
- **Compilation** : préparer dès le menu. Le jeu dessine un exemplaire minuscule de chaque effet (constructeur de `Volumes`) ; `renderer.compileAsync(scene, camera)` est l'autre moyen. Changer en jeu `transparent`, `side`, `blending`, `vertexColors`, ou ajouter une texture à une matière qui n'en avait pas, recompile.
- **Processeur** : ne pas créer de `Vector3` ou de tableau par image dans les boucles lourdes. Décor immobile : `matrixAutoUpdate = false` puis `updateMatrix()`.
- **Mémoire** : retirer un objet de la scène ne libère rien. `geometry.dispose()`, `material.dispose()`, et `texture.dispose()` à part, seulement si plus personne ne s'en sert. Une texture 2048 x 2048 prend environ 22 Mo.

## Rendre compte
Donner la mesure avant, la mesure après, au même endroit et avec les mêmes réglages, et dire ce qui n'a pas été mesuré.
