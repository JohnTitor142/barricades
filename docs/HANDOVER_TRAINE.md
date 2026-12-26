# Handover : traînée lumineuse sur la pointe des armes

Pour l'agent qui reprend le code. Écrit le 26/12/2026. Lire d'abord `CLAUDE.md`, puis `docs/ARMES.md` (refonte des armes, en attente
d'un choix de l'utilisateur), puis ce fichier.

> **FAIT le 26/12/2026** (étapes 1 à 5) : `client/src/maquette3d/traine.ts`, contrôlé par `tools/traine.mjs`. Réponses de l'utilisateur : couleur de
> l'élément, blanc sans élément ; tous les coups pour l'instant, à trier après la refonte ; visible en coop et sur mobile. Restent le tri des coups et
> le bloom (étape 6). La suite de ce fichier est l'état d'avant, gardé pour mémoire.

## 1. Ce qui est demandé

Un tracé lumineux sur la pointe de la lame pendant un coup, à la manière de Clair Obscur: Expedition 33. Règles :
- **seulement sur la pointe** : pas de traînée qui descend vers la garde ;
- visuel seulement : aucune règle de jeu ne dépend de cet effet ;
- utilisable sur toutes les armes qui ont une lame (épée, lames jumelles, grande épée, etc.), à brancher arme par arme.

## 2. Où on en est

- **Prototype validé par l'utilisateur** : `client/proto/traine-lame.html`, commité sur `claude/clever-thompson-wvj42i`.
  Il tourne tout seul (Three.js, rien d'externe). Il n'est pas dans le build (`vite build` ne prend que `index.html` et `p0.html`).
- **Version à consulter sans rien installer** : https://claude.ai/artifact/BAMfjpKoA4tLiUXzsjgFKK (même page, Three.js intégré).
- **Dans le jeu : rien.** Aucune arme n'utilise encore cet effet.

Ce que fait le prototype, à garder tel quel :
1. Une lame de test (pivot au pommeau, pointe et base en points locaux) qui fait un coup en arc.
2. Un buffer circulaire d'échantillons `{ base, tip, t }` rempli pendant le coup. Le ruban se construit entre deux échantillons consécutifs.
3. Dégradé le long du ruban (UV `x` = âge, `y` = 0 base, 1 pointe), fondu avec l'âge, blanc au cœur du bord tranchant.
4. **La base du ruban est invisible** (`alphas[base] = 0`) : seule la pointe brille. C'est le correctif demandé par l'utilisateur.
5. Réglage « longueur de lame traînée » : la base est ramenée vers la pointe (`base.lerp(tip, 1 - span)`), défaut 10 %.
6. Halo : sprite à dégradé radial, additif, à la pointe, pendant le coup.

## 3. Étapes proposées (dans l'ordre, chacune testable)

**Étape 1 : extraire le module.** Créer `client/src/maquette3d/traine.ts` avec une classe, par exemple `LameTrail` :
- `constructor(scene, color)` ;
- `sample(now, tipWorld, baseWorld)` : appelée à chaque frame pendant le coup ;
- `update(now, life)` : retire les échantillons morts, remplit les buffers, met à jour le halo ;
- `reset()` : vide la traînée (fin de coup, changement d'arme).
Garder `MAX = 64` et la géométrie allouée une seule fois (`DynamicDrawUsage`). Dans le prototype, `setDrawRange` limite le dessin.

**Étape 2 : trouver la pointe de chaque arme.** Les pointes sont définies dans `client/src/maquette3d/atelier.ts`, dans les appels à `lay(id, bone, tip, edge, long)`.
- Épée : `lay(id, 'sword', v(1, 1), v(1, -1), 0.86)`.
- Lames jumelles : `blade_R` et `blade_L`.
- La lance et les autres armes : voir les autres appels à `lay` dans le même fichier.
Il faut un point « pointe » qui suit l'os de l'arme dans la scène. Le plus simple : un `Object3D` enfant placé à la pointe de la partie, créé dans `armes.ts` (le `Wardrobe` des morceaux par arme) ou dans `atelier.ts`. Ne pas recalculer les coordonnées à la main.

**Étape 3 : déclencher l'effet sur le coup, côté client.** Le déclencheur est l'animation de coup de l'arme, pas la simulation : c'est la fenêtre pendant laquelle le coup est actif dans `client/src/maquette3d/chasseur.ts`. À la place de `swingT` du prototype, utiliser l'état d'animation existant. Ne pas toucher à `shared/`.

**Étape 4 : réglages par arme.** Couleur par élément (`shared/src/content/elements.ts`) ou par arme, longueur de traînée (`span`), durée (`life`). Les valeurs vont dans une table côté client, pas dans `shared/` (ce n'est pas une règle de jeu).

**Étape 5 : vérification.** Il n'existe pas encore d'outil pour cet effet. Créer `tools/traine.mjs` sur le modèle de `tools/effets.mjs` (Playwright, captures d'écran), qui lance un coup pour chaque arme et enregistre une planche de captures. Vérifier que la traînée ne descend jamais sous la garde.

**Étape 6 (plus tard) : halo et bloom.** Le bloom (`UnrealBloom`, un seuil et une intensité) n'est pas encore testé. À ajouter avec une option désactivable pour les machines faibles et le tactile.

## 4. Contraintes du projet à respecter

- Le rendu est en Three.js dans `client/`. La logique de jeu reste dans `shared/`, pure, sans horloge ni affichage. Ici, c'est du visuel, donc `client/` suffit.
- Les coups de boss doivent rester évitables en 250 ms : cet effet ne doit pas changer la lisibilité d'une attaque (ne pas masquer le monstre ; garder l'effet plus fin que la lame).
- Si un asset externe est ajouté (texture, son), l'inscrire dans `client/public/credits.txt` avec sa licence. Le prototype n'en utilise aucun.
- Commandes : `npm install`, `npm test`, `npm run typecheck`, `npm run build`. Le build ne doit pas embarquer `client/proto/`.
- Coop : les armes des autres joueurs passent par `client/src/maquette3d/reseau.ts`. Décision ouverte : montrer la traînée pour tous les joueurs (coût plus élevé) ou seulement pour le joueur local (défaut proposé).

## 5. Pièges déjà rencontrés dans le prototype

- Le ruban doit être dessiné avec des échantillons à **temps réel** (`clock` cumulé), pas avec un compteur de frames : sinon l'effet change avec 60 ou 144 Hz.
- Un échantillon peut sortir du buffer par `shift()` pendant le coup : toujours recalculer `drawRange` après le nettoyage.
- `frustumCulled = false` sur le mesh du ruban : sinon il disparaît quand la pointe quitte le cadre (sa boîte n'est pas à jour).
- Les couleurs passent par `uColor` (ShaderMaterial) et `haloMat.color` : les mettre à jour toutes les deux.

## 6. Questions ouvertes (à demander à l'utilisateur)

- Couleur : une couleur fixe, ou par élément / par arme ?
- Les coups qui déclenchent la traînée : tous les coups, ou seulement les coups forts (lien avec la refonte des armes dans `docs/ARMES.md`) ?
- Coop : voir les traînées des autres joueurs ?
- Mobile / tactile : désactiver le halo, ou garder la même version ?

## 7. État des fichiers

- `client/proto/traine-lame.html` : prototype autonome (commité).
- `docs/HANDOVER_TRAINE.md` : ce fichier.
- Rien dans `client/src/maquette3d/` ni dans `shared/` n'a changé pour cet effet.
