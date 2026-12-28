---
name: threejs-animation
description: "Animations Three.js du jeu Barricades : AnimationMixer, clips des modèles .glb, fondus, poses, os, squelettes copiés. À utiliser avant d'écrire ou de corriger côté client un mouvement de monstre, de chasseur ou de cheval : animation qui saute, se fige, ne se joue pas, transition brusque, os à bouger par le code, arme attachée à une main. Pas pour fabriquer un geste dans Blender (docs/MONSTRES.md)."
---

# Animations (three.js r188)

## Dans ce jeu
- Les gestes naissent dans Blender (`tools/blender/`). Le client les joue : `Actor` dans `client/src/maquette3d/main.ts` (monstres), `chasseur.ts`, `cheval.ts`.
- **Les règles commandent, l'animation suit.** Pendant une attaque, `Actor.show` écrit `action.time` à partir du temps de la fiche, puis `mixer.update(0)`. Ne jamais déduire un coup, une zone ou une durée de l'animation : les temps viennent de `shared/`.
- Chasseur et cheval avancent par pas fixe, `mixer.update(1 / TICK_RATE)`. Ne pas introduire `THREE.Timer` ni `THREE.Clock` : la boucle de `main.ts` tient le temps, l'arrêt à l'impact et le ralenti.
- Une animation absente doit lever une erreur (`Actor.action`), pas être ignorée.
- Copier un modèle animé : `cloneActor` (`scene.ts`), jamais `model.clone()`.

## Comment ça marche
`AnimationClip` = les données. `AnimationMixer` = le lecteur d'UN modèle. `AnimationAction` = un clip sur ce lecteur (temps, poids, vitesse).
`mixer.update(dt)` écrit la pose dans les os ; un même clip peut servir à plusieurs lecteurs.

Nom d'une piste : `nomDeLOs.propriété` (`hips.position`). Filtrer `clip.tracks` par nom donne un clip partiel : jambes d'une animation, buste d'une autre (voir `only` dans `chasseur.ts`).

## Pièges
- **Os bougé par le code** : le faire APRÈS `mixer.update()`, qui écrase tout ce qui a été écrit avant. Et le défaire avant la pose suivante si l'écart s'ajoute (`unbend`).
- **Position d'un os lue après une pose** : appeler `root.updateMatrixWorld(true)` avant, sinon on lit l'image précédente.
- **Rejouer un geste fini** : `action.reset().play()`. `clip.resetDuration()` ne rembobine pas, il recalcule la durée.
- **Geste joué une fois** : `setLoop(THREE.LoopOnce, 1)` et `clampWhenFinished = true`, sinon retour à la pose de repos.
- **Fondu** : l'action qui arrive doit être lancée, `next.reset().setEffectiveWeight(1).play()`, puis `next.crossFadeFrom(previous, secondes, false)`.
- **Temps écrit à la main** : rester sous `duration` (le jeu retire `1e-4`), sinon le clip boucle et montre sa première image.
- **Piste fabriquée** : autant de valeurs que `temps × taille` ; un compte faux donne des poses fausses, ou bloque `play()`.
- **Modèle qui disparaît au bord de l'écran** : sa boîte englobante est calculée une seule fois. Le jeu met `frustumCulled = false` sur les modèles animés.

## Vérifier
`node tools/voir.mjs <monstre> sortie.png` (regarder l'image), `node tools/gestes.mjs <arme> sortie.png`, `node tools/dodge.mjs <monstre>` si une attaque est concernée.
