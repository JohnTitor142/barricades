# Ajouter un monstre

Trois fichiers au nom du monstre, deux lignes d'index, un modèle fabriqué par script. Modèles à imiter : `griffon` (quadrupède ailé),
`scorpion` (insecte, bras, queue), `meduse` (flotte, tentacules). Lire ces trois-là avant d'écrire.

| Fichier | Contenu |
|---|---|
| `shared/src/content/monstres/<id>.ts` | la fiche : points de vie, faiblesses, parties, matériaux, attaques et leurs temps (ms). **Seule source des temps** |
| `shared/src/content/vivres.ts` | une ligne dans `FLESH` : sa viande, ou `null` si rien ne s'y mange (un test la réclame) |
| `tools/blender/monstres/<id>.py` | le modèle et ses animations ; lit la fiche, écrit `client/src/maquette3d/assets/monstres/<id>.glb` |
| `client/src/maquette3d/monstres/<id>.ts` | ce qui blesse, ce qu'on voit et entend, les zones qu'on frappe, les textes |
| `shared/src/content/monstres/index.ts` et `client/src/maquette3d/monstres/index.ts` | une ligne d'import et une ligne dans la liste |

## La fiche (`base.ts` : `attack`, `rage`, `CRY`, `GAIT`, `WOUND`)
`attack(id, total, dégâts, [[début, fin]…], visée, { d: [de, à], a: [angle de, à], often }, extra)`.
- 5 ou 6 attaques, plus `CRY`. Au moins une de près (devant), une pour qui est derrière ou collé, une à mi-distance, une de loin (≥ 15 m), et partout où il peut
  être une attaque possible. Plus de la moitié ont `fells` (mètres de vol du chasseur, 4 à 8). Distances minimales basses (5 à 9 m) : un joueur qui se tient à 12 m doit toutes les voir.
- **Évitable avec 250 ms de réaction** : premier coup à 750 ms au plus tôt ; la visée s'arrête au moins 380 ms avant chaque coup ; un coup qui blesse tout autour (`around`) dure 120 ms au plus ;
  un fauchage 100 à 250 ms ; `flight` : l'ombre se fige (`lock`) au moins 450 ms avant `to`, et `active` commence à `to`. Coups successifs espacés d'au moins 550 ms, et si l'attaque a `fells`, 2,2 s au plus du premier au dernier.
- `rest: { at, ms, sway }` : repos où on le punit, posé après le dernier coup, là où l'animation est immobile et basse. `total` ≥ dernier coup + 1200.
- `rush` (ruée : le jeu l'avance), `flight` (bond, vol, ou passage sous terre : le jeu le place au-dessus de sa cible), `shoots` (`muzzle` : distance de la gueule au centre, dans l'unité du modèle ; doit coller à l'animation),
  `push` (mètres), `low: true` si le coup rase le sol (on peut sauter par-dessus), `spin` (il tourne vraiment : voir la Vouivre).
- **Carnet** : après tout changement d'attaque, `node tools/carnet.mjs <id>` refait ses films (un test le rappelle).
- **Suites de coups** (`combos`, `flow` de chaque attaque), `leap` (bond sans cible, en avant ou en arrière), `after: 1` (attaque réservée à l'après première rage), `pauseMs`, `run` : la Vouivre est le modèle, voir « Revue des monstres » dans BOSS.md.
- Gestes du Cocatrix, utilisables par tous : `hops` (petits bonds vers la cible, mesurés à chaque départ), `leap.aside` (pas de côté, à droite puis à gauche), `pools` (nappes laissées au sol ; réglages communs dans `POOL`, `shots.ts`),
  `plants: { at, to }` (si le dernier coup n'a touché personne à cet instant, l'attaque `to` la remplace ; `to` a `range: NEVER` et 0 dégât). Une attaque à 0 dégât ne compte pas dans la longueur d'une suite.
- Gestes du Crapaud, utilisables par tous : `grabs` (le coup ramène sa cible à cette distance ; une suite `caught: true` ne part que s'il l'a eue), `swell: { from, to, share, into, weak }` (il enfle : assez frappé, `into` prend la suite),
  `spill` (ses `drop` laissent une nappe), `dry` (plus de nappes une fois cette partie cassée).
- Gestes du Tigre, utilisables par tous : `bolts` (l'éclair en retard : comme `pools`, mais la foudre tombe 1 s après sur la marque ; réglages dans `BOLT`, `shots.ts` ; coupé par `dry`),
  `prowl: { from, to, keep, speed }` (il tourne autour de sa cible, le corps de profil, la tête tournée vers elle par le jeu ; avec `swell`, assez frappé, il trébuche),
  `hops.through`, `hops.turn` et `reach` négatif (il traverse sa cible, se retourne et recommence). `tools/dodge.mjs` mesure aussi les éclairs.
- Gestes du Basilic, utilisables par tous : `blocks` sur une salve de boules (elle laisse un bloc de pierre), `smash` (l'attaque qui suit s'il heurte un bloc en pleine ruée), `gaze` (un regard à éviter de dos ou caché), `straight` et `spread` (salve droit devant, éventail réglable),
  `whole` (salve perdue une fois cette partie cassée), `softer` (dégâts réduits une fois cette partie cassée). Volte sans dégâts : `hops` sans période, avec `turn`.
- `crash` (ruée dans le mur), `greed` (il charge qui boit), `NEVER` (attaque en suite seulement) : le Minotaure est le modèle, surtout pour un monstre armé et debout.
- `rank` : de 1 à 4, le niveau de ses armes moins un (testé) ; c'est lui qui dit à quel niveau de compte il s'ouvre (`rank.ts`).
- Faiblesses : exactement un élément à 3, au moins un à 0 (le sien), une altération à 3. `hp` : le robot doit gagner en 2 min 15 environ avec l'équipement du rang d'avant (`duel.mjs <id> epee 300 rang`), soit 6500 à 12 000, `size` = 1 à 2,2 × `BOSS_SIZE`. `stopAt` : la distance où sa première attaque de face touche. `girth` : rayon du corps (unité du modèle).
- 2 ou 3 parties cassables (`share` 0,1 à 0,18), chacune donne son matériau ; `trophy` en donne un autre. Une gemme `<id>_gemme` (`shape: 'gemme'`, rang + 2) est obligatoire : elle se dépèce, et sert une seule fois par set (plastron s'il a une armure, sinon son arme). Une partie `queue` tombe et se dépèce. Identifiants `<id>_quelquechose`, `look: { shape, tint, rank }` (formes : `materials.ts`).

## Le modèle (`kit.py` : pièces ; `bete.py` : squelette et gestes)
Face vers -Y, Z en haut, sol à z = 0 ; le chasseur mesure 1,7. `follow([os…])` avant chaque pièce ; `flesh` = muscles fondus, `tube` = écailles, `spike` = corne, griffe, plume, plaque, `web` = membrane, `ball`.
`layer('x')` … `layer('x_casse')` … `layer()` : ce qui part quand la partie casse, et ce qui reste (obligatoire si `falls: false`).
- La silhouette doit se reconnaître en noir, de loin : proportions franches (une chose énorme, une chose petite), 3 ou 4 couleurs saturées, un accent lumineux. Pas de petits détails : 1 pixel ≈ 8 cm.
- `Beast(...)` : lire sa documentation. Tout monstre a `head` et `jaw` (même sans gueule visible : l'os d'où il crache). Au plus 14 000 triangles et 60 os.
- Un geste par attaque : `bite, slam, swipe, sweep_tail, charge, leap, dig, spit, breath, stomp, spin, gust, roar`, enrichi par `extra=lambda ms, a: {...}`, ou une fonction à soi avec `b.play`. `basics()` donne attente, marche, à-coups, étourdi, chancelle, mort.
  **Personnaliser** : `idle`, `walk`, `slump` (effondré), `dead`. Deux monstres ne doivent pas bouger pareil. Dans `pose`, angles en degrés, déplacements en unités du modèle.
  Un geste rejoué sous le même nom remplace le premier (utile pour refaire `idle` ou `rage`). Regarder surtout `stun` et `death` : une queue ou une aile y passe vite sous le sol.
- `finish((os…))` imprime où sont ces os quand ça touche, en mètres : les zones de la fiche et du client doivent s'y accorder.

## L'apparence (`gestes.ts`)
`moves(MONSTRE, { head, feet })` puis `m.bite, m.slam, m.claw, m.tail, m.gust, m.stomp, m.charge, m.leap, m.dig, m.spit, m.breath, m.aura, m.rage`. Le second nombre d'un `Point` est la distance le long de l'os (unité du modèle).
- Ce qu'on voit est ce qui touche. Une couleur et une forme d'effet par attaque : on ne doit jamais confondre deux attaques.
- `tell` : une ou deux phrases, le signal puis quoi faire. Français simple, tutoiement, apostrophes ’. Contenu original : aucun nom ni monstre d'un autre jeu.

## Vérifier (tous doivent passer)
```bash
python tools/blender/monstres/<id>.py        # Python avec bpy
node tools/voir.mjs <id> planche.png         # planche contact : REGARDER l'image ; "silhouette" ou "clip,clip" pour voir de près
node tools/dodge.mjs <id>                    # aucune ligne NON
node tools/effets.mjs captures <id>          # aucune ligne NON ; REGARDER les captures
node tools/portee.mjs <id>                   # chaque partie descend-elle à hauteur d'épée ? Sinon : b.bows = {attaque: pose courbée} avant b.basics
node tools/duel.mjs <id>                     # le robot le combat ; avec `epee 300 rang` : 100 à 190 s, sinon régler hp
node tools/meute.mjs <id>                    # à deux joueurs : casse, poison, victoire, butin
npm run typecheck && npm test                # (les images du menu : node tools/icones.mjs)
```
