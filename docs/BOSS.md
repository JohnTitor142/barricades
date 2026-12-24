# Jeu de boss en coop : décisions et état

Remplace Barricade (zombies). Source : `docs/HANDOVER_BARRICADE.md` du dépôt public `JohnTitor142/commandants`.
Dernière version « zombies » : commit `914ad57` (`zombies-final`).

## Décidé avec l'utilisateur (24/12/2026)
- TypeScript partout (`shared/` = simulation pure, utilisée par le client puis par un serveur Node).
- Clavier-souris. Médiéval-fantastique. Personnages et dessins originaux.
- Mort : joueur à terre relevable, 3 vies d'équipe.
- Combat de 8 à 12 min. Progression : équipement façon Monster Hunter (étape P3).
- 1 à 4 joueurs, boss uniquement. Étapes P0, P0 bis, P1, P2, P3 : voir le handover § 6.

## Direction artistique (24/12/2026)
- Pixel art, rien de repris de Barricade. Monstres imposants. Les attaques se lisent au corps du boss ; les zones au
  sol restent seulement comme aide de développement.
- Essai : `client/src/maquette/` (`maquette.html`) : monstre fait de boules sur un squelette, rendu en 4 tons en direct
  (principe de `tools/build_drake.py` de Commandants). `npm run maquette` en fait une page unique. Pas en ligne sur le
  site du jeu, pas relié à `shared/`. EN ATTENTE de l'avis de l'utilisateur.

## Maquette 3D (24/12/2026, en attente d'avis)
- `client/maquette3d.html` + `client/src/maquette3d/` : Three.js, image calculée petite puis agrandie, contours,
  silhouette du chevalier quand il est caché. Caméra inclinable et tournante. `npm run maquette3d` = page unique.
- Modèles KayKit (CC0), réduits par `tools/trim-models.mjs`. Le squelette géant ne sert qu'à l'essai (style cartoon).
- Constat : ses animations d'origine préparent à peine les coups (hache contre la poitrine). `windups.ts` ajoute nos
  préparations par-dessus en orientant quelques os ; case « Préparations renforcées » pour comparer.
- Pas reliée à `shared/`, pas en ligne sur le site du jeu.

## Monstres (24/12/2026)
- Modèles du commerce écartés (rien de payant ; le gratuit ne convainc pas). On les fabrique avec Blender en Python.
- Premier jet : `tools/blender/behemoth.py` (images seulement : ni squelette, ni animation, ni export). En attente d'avis.

## P0 (hors ligne, 2D, formes simples)
`npm install` puis `npm run dev` -> http://localhost:5180 (Node >= 22.18). `npm test`, `npm run typecheck`,
`npm run windows` (à quels instants la roulade évite chaque attaque).

- `shared/src/content/` : valeurs de jeu (`hunter.ts` : personnage et coups ; `brute.ts` : boss et attaques).
- `shared/src/hunter.ts`, `world.ts` : règles, à 60 ticks/s, sans affichage ni horloge. `shapes.ts` : zones de touche.
- `shared/tools/robot.ts` : robot qui vérifie que chaque attaque est évitable avec 250 ms de réaction.
- `client/` : PixiJS. Arrêt à l'impact et secousse sont côté client (au réseau, ils ne doivent pas figer les autres).
- Écart au handover : saut écrasant annoncé 1 200 ms (et non 900) et rayon 100 px. À 900 ms, il restait 77 px de
  marche après réaction pour sortir d'une zone qui en demande 126.

## Pas encore fait
Relever un allié (il faut 2 joueurs : P1), jauge de déséquilibre, parties cassables, phases, projectiles.
Barricade a été effacé le 24/12/2026 (accord de l'utilisateur) : P0 est en ligne à sa place. `server/` (Node) ne répond
qu'à `/health` ; le Caddyfile relaie déjà `/ws` pour P1. À reprendre en P1 : la version de protocole qui fait recharger
un client périmé.

Critère de sortie de P0 : « ça pèse et les coups reçus sont justes » (à juger en jouant).
