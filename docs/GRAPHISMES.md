# Graphismes : état des lieux et étude des technos (26/12/2026)

Proposition, rien de décidé, aucun code du jeu touché. Référence citée par l'utilisateur : Octopath Traveler (HD-2D).

## En bref
- Garder Three.js et les modèles 3D. Ne pas passer aux sprites, ne pas changer de moteur.
- Ce qui sépare le jeu d'Octopath est surtout la LUMIÈRE, le post-traitement et la densité du décor, pas la technique des personnages.
- Premier essai conseillé : une scène témoin (la forge au bourg) avec lumières locales, halo et flou de profondeur, à comparer avant / après.

## Le jeu aujourd'hui (captures en Chromium sans carte graphique)
Technique : 3D calculée en petit (960 x 540 sur un écran 1920 x 1080, pixels « Fins ») puis agrandie sans lissage, 4 niveaux de
lumière (« toon »), contours lus dans la profondeur, ombres nettes. Deux lumières (ciel et soleil). Aucune lumière locale, ni halo,
ni flou de profondeur. Chasseur : 43 pixels de haut dans la vue mesurée.

| Ce qui marche | Ce qui fait « maquette » |
|---|---|
| Contours : chasseur et monstres se détachent | Sol de l'arène : un quadrillage uniforme, sans usure ni relief |
| Bourg cohérent et chaleureux, couleurs franches | Arène presque vide : des poteaux et une plaine brune |
| Silhouettes de monstres lisibles (golem : cœur et runes) | Lampadaires, fenêtres et forge colorés mais n'éclairant rien |
| Pipeline Blender en Python, reproductible | Lumière identique partout, peu de contraste entre premier plan et fond |
| | À x2, l'effet pixel est discret : on lit surtout du « low poly » à contours |

## Les familles techniques du marché
| Famille | Exemples | Moteur | Pour ce jeu |
|---|---|---|---|
| Sprites 2D dessinés dans un décor 3D (HD-2D) | Octopath Traveler I, II, 0 ; The Adventures of Elliot | Unreal 4 puis 5 | Non pour les personnages, oui pour la lumière |
| 2D pixel avec éclairage dynamique | Sea of Stars (chaîne de rendu maison, normal maps) | maison | Non (caméra 2D) |
| 3D prérendue en sprites | Dead Cells | outils maison | Non (vue de côté, équipement figé par image) |
| 2D pixel classique | CrossCode, Eastward, Hyper Light Drifter, Moonlighter | HTML5, maison, GameMaker, Unity | Non |
| 3D calculée en petit (« 3D pixel art ») | Project Shadowglass, Duel Corp, nombreux prototypes Godot / Unity | variés | C'est la famille du jeu |

La colonne « Moteur » des lignes 2D classiques vient de mes connaissances, pas revérifiée.

### Pourquoi pas des sprites comme Octopath
La caméra du jeu tourne : il faudrait dessiner chaque animation de chaque monstre sous 8 angles, et chaque combinaison arme et armure.
Avec plus de 25 monstres et un équipement visible, c'est hors de portée d'une personne. La 3D donne tout cela gratuitement.
Octopath a une caméra très contrainte ; dans sa suite, l'équipe devait encore vérifier jusqu'où la tourner sans abîmer l'image.

### Pourquoi pas un autre moteur
| Moteur | Coût | Navigateur | Ce qu'on perdrait |
|---|---|---|---|
| Three.js (actuel) | gratuit | natif | rien |
| Godot 4 | gratuit (MIT) | WebGL 2 seulement, pas de C# | client à réécrire, `shared/` à porter |
| Unity | gratuit sous 200 000 $ de revenus et financements, puis 2 310 $ par poste et par an | export web | idem |
| Unreal 5 | 5 % au-delà de 1 M$ | pas d'export web officiel (à revérifier) | tout, dont le jeu dans un lien |

## Le marché autour du jeu
- Chasse au monstre : dominée par Monster Hunter (3D réaliste, 4 joueurs). Je n'ai trouvé AUCUN indé en pixel art, en coop, centré sur
  cette boucle : seulement des jeux voisins (Rabbit and Steel : boss en coop, roguelike) et de petits projets itch.io. Recherche web
  limitée, pas un inventaire de Steam : « pas trouvé » ne veut pas dire « n'existe pas ».
- Revenus sur Steam : la médiane est très faible. Une base par étiquettes donne environ 570 $ pour « pixel graphics », 800 à 1 000 $ pour
  « action RPG » et 1 400 à 2 300 $ pour « co-op » (méthode non publiée, ordre de grandeur seulement). La coop aide la longue traîne.
- Un jeu jouable à 4 depuis un simple lien est un argument que les concurrents installés n'ont pas.

## Ce qu'on peut reprendre d'Octopath, dans Three.js
Ordre conseillé (effet visuel rapporté au travail, estimation non mesurée) :

1. **Lumières locales** : forge, lampadaires, fenêtres, braises des monstres, éléments des armes. En nombre limité (coût par lumière).
2. **Halo (bloom)** sur ce qui brille déjà, calculé à la petite résolution, donc peu coûteux.
3. **Flou de profondeur léger** (effet maquette) au lointain : la profondeur est déjà disponible dans `createPixelRenderer`.
   Jamais sur le monstre, ses zones d'attaque ni les joueurs.
4. **Étalonnage** : une ambiance de couleur par lieu (nuit bleue et torches, soir orange), bords assombris.
5. **Sol et décor** : textures peintes en pixels, taches, herbes, débris, à la place du quadrillage.
6. **Particules** : poussière dans la lumière, braises, neige.

Les points 1 à 4 touchent le rendu seul (`scene.ts`), aucune règle. Les points 5 et 6 demandent plus de travail artistique.

## Scène témoin à la forge (26/12/2026, en attente d'avis)
Points 1 à 4 essayés sur la page de visite du bourg seulement (`ville.html`, boutons ou touches 1, 2, 3) : le jeu en ligne ne change pas.
`client/src/ville/ambiance.ts` (lumières, soir) ; halo, flou et bords assombris dans `createPixelRenderer` (`scene.ts`).
- 8 lumières données aux lampes et au foyer les plus proches du chasseur ; elles traversent les murs (pas d'ombre).
- Le « toon » de three.js éclaire aussi les faces qui tournent le dos : coupé pour les seules lumières locales.
- Coût en Chromium SANS carte graphique, 1600 x 900, devant la forge : 14 à 15 images/s avant, 8 avec tout, 12 avec halo et flou sans
  lumières. Les lumières coûtent le plus. Ces chiffres ne disent PAS la fluidité sur une vraie machine : à lire sur le compteur de la page.

## Scène témoin en combat (26/12/2026, en attente d'avis)
Touche V en jeu, ou F2 « Ambiance à l'essai » (coupée par défaut). `client/src/maquette3d/ambiance.ts`.
- But : la LECTURE. Sol et murs assombris (x 0,42) et usés dalle par dalle, contre-jour bleu, lueurs du monstre avec halo, éclair de
  lumière à chaque coup porté, flou au-delà du combat seulement. Aucune règle touchée.
- Écarté après capture : de longues fissures au sol, qui se lisaient comme des traits de danger.
- Coût sans carte graphique, 1600 x 900 : 44 à 54 ms par image avant, 73 à 83 avec. À mesurer sur une vraie machine.
- À juger en mouvement : éclair d'impact, usure du sol, et si les allées claires (repères de vitesse) restent assez visibles.
- Pas fait : halo sur les armes à élément et les attaques au sol, réglage par monstre.

## Impact (26/12/2026, en attente d'avis)
Touche B, ou F2 « Impact à l'essai » (coupée par défaut). `client/src/maquette3d/impact.ts`. Aucune règle touchée.
- Constat avant : l'arrêt à l'impact existait (épée 65 à 290 ms, lance 53 à 104, lames 51 à 60, sur les dégâts bruts), mais tout s'y
  figeait, secousse et particules comprises ; éclats en particules seulement avec une arme élémentaire ; aucune poussière sous les pas.
- Pendant l'arrêt : le monstre tremble, la caméra encaisse dans le sens du coup, les éclats continuent au ralenti. Arrêt d'au moins 70 ms.
- Éclats orange (rouges sur point faible), débris sur les gros coups, couronne de poussière quand une attaque ébranle le sol.
- Pas : poussière quand un membre levé retombe, lu sur les os du modèle. Rien pour méduse, spectre et ver (pas de pattes), peu pour le dragon long.
- À juger en mouvement : la durée de l'arrêt avec les lames jumelles, la force du recul de caméra, la quantité de poussière.
- Pas vérifié : la coop (l'arrêt n'y fige que son propre chasseur), la fluidité sur une vraie machine.

## Décors d'arène à l'essai : carrière (golem), grotte (vouivre) (26/12/2026, en attente d'avis)
Touche H, ou F2 « Décors d'arène à l'essai » (coupée par défaut). `client/src/maquette3d/decors.ts`. Aucune règle touchée.
- Avis après essai : bien mieux qu'avant et fluide, mais le sol reste plat, les objets posés chargeaient sans donner de relief, et les
  montagnes en triangles du fond ne vont pas. Fait : sol allégé, montagnes retirées, la vouivre passée dans une grotte.
- Grotte : plateau de basalte sur la lave, paroi éclairée par le bas (dessinée de l'intérieur seulement : la caméra voit à travers
  quand elle est derrière), stalactites, stalagmites, restes de proies, nids.
- Règles de pose : rien de haut près du bord ; sur le sol de jeu, rien au-dessus de 14 cm.
- Pas un décor par monstre pour l'instant.

### Le relief sur le sol de jeu
La limite vient des RÈGLES, pas du rendu : `shared/` place tout le monde sur un plan, sans hauteur de terrain. Des dalles ou des
ombres peintes ne font pas un relief. Trois voies : (1) combat à plat, relief autour (choix conseillé) ; (2) bosses douces seulement
à l'image : chasseur et monstre montés par le client, mais portée des coups, ombres, marques et effets supposent un sol plat ;
(3) vrai relief dans les règles : pentes, portée, déplacements, attaques et esquive à refaire et à retester pour chaque monstre.

## En ligne (26/12/2026)
Ambiance, impact et décors (golem, vouivre) sont allumés d'office, à la demande de l'utilisateur ; V, B et H les coupent, F2 aussi.
Le réglage n'est pas mémorisé. Les sections « à l'essai » ci-dessus sont leur histoire. Le bourg aussi, sur toute la ville (19 lanternes,
le foyer, les fenêtres) : « le soir » par défaut, V passe au jour puis à l'image d'origine ; le plan reste éclairé de jour. Pendant la furie des lames jumelles, l'arrêt à l'impact garde sa valeur réduite.

## Flou au lointain retiré (27/12/2026)
Avis après mise en ligne : « trop violent, on devrait pouvoir voir clair de loin, surtout qu'il y a des gros mobs ». Retiré en combat
comme au bourg ; halo, lumières et bords assombris restent. Les mentions du flou plus haut sont l'histoire.

## Risques à mesurer
- Lisibilité des attaques : halo et flou ne doivent rien masquer (règle des 250 ms de réaction).
- Fluidité sur téléphone et petite carte graphique : prévoir de couper les effets avec la baisse automatique de qualité.
- Les captures sans carte graphique ne disent rien de la fluidité : à mesurer sur une vraie machine.

## Sources
Pages officielles non ouvertes (hôtes bloqués par le réseau de la session) : faits tirés d'extraits de recherche.
- HD-2D : <https://en.wikipedia.org/wiki/HD-2D>,
  <https://www.unrealengine.com/en-US/developer-interviews/octopath-traveler-ii-builds-a-bigger-bolder-world-in-its-stunning-hd-2d-style>
- Octopath 0 et Elliot : <https://en.wikipedia.org/wiki/Octopath_Traveler_0>,
  <https://en.wikipedia.org/wiki/The_Adventures_of_Elliot:_The_Millennium_Tales>
- Sea of Stars : <https://sabotagestudio.com/presskits/sea-of-stars/>, <https://www.kickstarter.com/projects/sabotagestudio/sea-of-stars>
- Dead Cells : <https://www.jikguard.com/news/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-dead-cells>
- 3D pixel art : <https://github.com/bababuyyy/unity-isometric-pixel-pipeline>, <https://threejsresources.com/guides/pixel-art-rendering>,
  <https://en.wikipedia.org/wiki/Project_Shadowglass>
- Moteurs : <https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html>, <https://unity.com/products/pricing-updates>,
  <https://ai-game.dev/blog/unity-pricing-unreal-royalties-2026>
- Marché : <https://games-stats.com/steam/tags/>, <https://en.wikipedia.org/wiki/Rabbit_and_Steel>,
  <https://itch.io/games/tag-monster-hunter>
