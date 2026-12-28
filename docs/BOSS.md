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

## REPRISE (24/12/2026)
Avis de l'utilisateur sur le béhémoth animé : « c'est pas mal », on repart de cette base.

Demandé pour la suite : quelques autres idées de monstres (« mobs »).

Trois chasseurs jouables (25/12/2026, EN ATTENTE d'avis), faits par nous ; menu en haut de la maquette. Chacun répond autrement
aux mêmes attaques : la grande épée encaisse, les lames traversent, la lance bloque.
- Règles pures : `shared/src/slayer.ts` ; ce qu'est une arme : `content/weapon.ts` ; fiches (mètres, ms) : `greatsword.ts`,
  `twinblades.ts`, `lance.ts` ; tests `slayer.test.ts`. Nouvelle arme = une fiche + un modèle. Le chasseur 2D de P0 (`hunter.ts`)
  n'est pas touché. Celui-ci a vocation à le remplacer (à décider).
- Modèles : `<dossier>/bin/python tools/blender/<chasseur|lames|lance>.py client/src/maquette3d/assets/<même nom>.glb` (5 s).
  `hero.py` : squelette, poses, courses et roulades communs. Durée d'un clip de coup imposée (vérifiée au chargement).
  Branchement et étirement des clips : `client/src/maquette3d/chasseur.ts`.
- Modèles compressés dans la page (`*.glb?gz`, voir `client/vite.config.ts`) : 5 Mo au lieu de 16, limite de la page partagée.

Lames jumelles (éclaireur à capuche) : clic gauche entaille, entaille, ciseaux ; clic droit bond tranchant, ou danse des lames (6 frappes, engagée,
30 d'endurance) pendant un enchaînement. Une roulade peut couper la préparation d'une entaille. Fureur, furie et roulade tranchante : voir « Lames jumelles,
refonte » (l'Élan, + 35 % de dégâts, a été retiré). Arme sortie 5,8 m/s.

Lance et bouclier (chevalier) : clic gauche estocs (4,2 m de portée, étroits, faibles), clic droit tenu = garde de face (150°), même au milieu d'un estoc.
Bloquer coûte 0,9 d'endurance par point de dégât et laisse passer 12 % ; endurance vide = garde brisée, moitié des dégâts. Garde levée moins de
260 ms avant l'impact = parfaite, gratuite, repousse le monstre ; pas en martelant : 400 ms de repos après une garde levée POUR RIEN, aucun après une garde
réussie (section « Garde parfaite »). Ripostes, jauge et Perce-rempart : voir « Lance, refonte ». Arme rangée : ruée de 6 m. Mesuré : la garde bloque toutes les
attaques après 250 ms de réaction, fenêtre de garde parfaite de 117 à 200 ms.

Grande épée (masque à cornes, écharpe) :
- Demande d'origine : « attaques, mouvements et apparence d'un personnage jouable pour jauger les attaques », esprit Monster
  Hunter (préparations, combos, preshot). Preshot = lancer sa charge avant l'ouverture pour que le coup tombe dedans.
- (AVANT la refonte du 26/12, voir « Grande épée, refonte ») Clic gauche : entaille -> puissante -> vraie entaille (2 frappes), chacune chargeable : 350 / 750 / 1200 ms = dégâts x 1,7 /
  2,7 / 4 ; à 1900 ms elle part seule, au niveau 2. Clic droit : balayage -> remontée. Clic droit pendant une charge : charge
  d'épaule, moitié des dégâts reçus, sans broncher, l'enchaînement avance. Pas de roulade pendant préparation ni charge.
- Arme sortie 4,2 m/s, rangée 6,5, sprint 9 (Maj range l'arme en 450 ms). Les coups ne coûtent pas d'endurance.
- Deux frises sous l'image (monstre, chasseur) à la même échelle ; trait jaune = coup placé ; « PRESHOT » si réussi.
- Calculé, meilleur enchaînement avant le danger suivant : cleave 242 dégâts en réaction (250 ms), 344 en preshot (vraie entaille
  de niveau 2) ; morsure 242 ; souffle 276 ; piqué et écrasement 344 sans preshot.

Deux dragons, silhouettes VALIDÉES par l'utilisateur (24/12/2026) :
- Vouivre de cendre : squelette (45 os) et animations faits, jouable dans la maquette, EN ATTENTE d'avis.
  `<dossier>/bin/python tools/blender/vouivre.py client/src/maquette3d/assets/vouivre.glb` (environ 20 s).
  - `cleave` : queue enroulée à sa gauche jusqu'à 1000 ms, demi-tour, elle blesse de 1050 à 1850 (devant lui vers 1700),
    il finit de dos et y reste (voir « La Vouivre bouge comme une bête ») = punition. Portée 14 m. Refuge : contre ses pattes (moins de 4 m).
  - `bite` + `bite_near` (mélangées selon la distance, choisies de 6 à 13,5 m) : impacts à 800, 1600, 2850 ms. La gueule s'ouvre 450 ms
    avant chaque impact et il cesse alors de viser : c'est le signal.
  - `dive` (envol et piqué, de 13,5 à 38 m, et parfois contre un joueur collé) : décolle à 700 ms, plane au-dessus de sa cible (16 m/s), ailes refermées et ombre
    figée à 3000 = signal, impact à 3650, cornes plantées jusqu'à 5200 = punition. Le clip fait la hauteur, `flight` dans
    `foes.ts` le déplacement. En vol, `addDropShadow` remplace l'ombre du soleil par une ombre à la verticale.
    Mesuré : 167 ms de marge à l'arrêt ; qui court ou sprinte déjà de côté y échappe sans rouler (à trancher en jouant).
  - `gust` (battement d'ailes, à moins de 5,5 m) : se cabre, ailes dressées à 780 = signal, souffle à 1200 sur 6 m tout autour
    (plus sous les ailes) ; repousse de 7 m en 450 ms (`push` dans `foes.ts`). Rouler à travers garde au contact, ailes à plat
    jusqu'à 2100 = punition. Mesuré : 150 ms de marge ; courir après le signal ne suffit pas, partir dès 400 ms suffit.
    Contre une cible collée (moins de 4,5 m), il tente encore parfois le cleave (40 %), qui la rate : ouverture voulue.
  - `embers` (crachat de braises, 12,5 à 65 m) : boules de feu à 950, 1550 et 2250 ms (éventail de 5), 17 m/s ; gueule ouverte 350 ms avant.
    À plusieurs, chacun la sienne. Sous sa gueule, elles passent au-dessus.
  - `breath` (souffle de feu, 8 à 26 m) : jet de 19 m qui balaie de sa gauche à sa droite de 1300 à 2700. Refuge sous le cou (moins de 9 m).
    Ensuite tête basse jusqu'à 3600 = punition, tête à portée.
  - `rain` (pluie de braises, partout) : 5 salves de 1000 à 2800, une braise sur chaque joueur et deux au hasard, qui tombent 1,3 s plus
    tard ; l'ombre se remplit. Tête hors d'atteinte, corps sans défense.
  - `idle`, `walk`, `stun`, `death`.
- Long des marées (dragon chinois) : `long.py` et `long.glb` sont l'ancien modèle fixe, qui ne sert plus ; le vrai est dans `monstres/long.py`.
- `tools/blender/kit.py` : outils communs, dont `follow()` (quels os suit une pièce), `Rig` (squelette, poids, clés) et `track()`.
- `client/src/maquette3d/foes.ts` : attaques et temps par monstre ; les touches sont lues sur les os (ce qu'on voit touche).
- `node tools/dodge.mjs [vouivre|behemoth] [epee|lames|lance]` (Playwright requis) : marge d'appui de la roulade après 250 ms de réaction, par
  attaque et par place. Mesuré : au moins 133 ms partout, 167 ms pour le béhémoth.
- Combat de la maquette (EN ATTENTE d'avis) : 3 vies, 100 PV, roulade 500 ms (invincible de 40 à 290 ; depuis, elle s'use, voir plus bas).
  - Zones frappables lues sur les os (`parts` dans `foes.ts`), sous 3,4 m de haut ; tête = dégâts x 1,5 (nouveau, à valider).
  - Points de vie : Vouivre 5500, béhémoth 3700 (provisoires). Dégâts : cleave 35, morsure 25, piqué 40, souffle 15, poings 35.
  - `node tools/duel.mjs [vouivre|behemoth] [epee|lames|lance] [secondes]` : robot (très bon joueur, donc borne haute).
    Mesuré, joueur qui anticipe / qui réagit : Vouivre : épée 95 s / 2 min, lames 100 s / 2 min 05, lance 100 s / 1 min 45.
    Béhémoth : 34 à 40 s avec les trois. Une bonne part des dégâts tombe dans la pause de 1,2 s entre deux attaques.
- `tools/planche.mjs` photographie un modèle dans le rendu du jeu, avec le chasseur pour l'échelle.
- Tailles DÉCIDÉES : on ne réduit pas les monstres (béhémoth 12 m, Vouivre 27 m, Long 41 m), on agrandit l'arène : au moins
  20 s de sprint en ligne droite sans toucher un mur.
- Autres idées proposées, non retenues pour l'instant : Tarasque, Hydre, Loup-drake, Basilic fouisseur.

Grande arène (maquette 3D seulement) : 182 m de diamètre, 20,1 s de sprint mesurées d'un bord à l'autre (180 m).
- Le sprint (Maj, 9 m/s ; course 6,5 m/s) n'existait pas : vitesse à valider, l'arène en découle (`scene.ts`). Pas d'endurance.
- Milieu vide, dallage clair en repère, flèche vers le monstre hors de l'image, caméra et ombres qui suivent le chasseur.
- Le Long y est posé, immobile. Les monstres accélèrent jusqu'à 6,5 m/s quand ils sont loin (provisoire).
- P0 (`shared/`) garde sa petite arène. À revoir au passage en 3D : le boss y marche à 90 px/s contre 220 pour le joueur
  et n'attaque pas au-delà de 900 px ; l'assommer contre un mur sera rare ; prévoir de quoi punir la fuite.

Comment travailler :
- Branche `claude/adoring-brahmagupta-7urq62`. Rien sur `main` sans accord (un push y remplace le jeu en ligne).
- Blender : `uv venv -p 3.13 <dossier> && VIRTUAL_ENV=<dossier> uv pip install bpy` (~1 Go, hors dépôt), puis
  `<dossier>/bin/python tools/blender/behemoth.py client/src/maquette3d/assets/behemoth.glb [dossier_images]`.
- Juger à l'œil : images de contrôle Blender, puis captures de la page avec Playwright (Chromium, rendu SwiftShader).
- Maquette partagée avec l'utilisateur : https://claude.ai/artifact/LNW2E77TbMDap2NMEsDdtT (`npm run maquette3d`,
  puis mettre à jour cet artefact-là).
- Pas encore vérifié : fluidité sur une vraie machine.
- Points faibles connus du béhémoth : peau « pâte à modeler », tête petite et basse, pattes arrière maigres.
- Idée proposée, pas encore validée : ajouter un coup de queue.

## Maquette 3D et premier monstre (24/12/2026, en attente d'avis)
- LE JEU EN LIGNE depuis le 25/12/2026 : `client/index.html` + `client/src/maquette3d/` (menu, combat, entraînement, Échap = pause,
  F2 = outils d'essai). L'ancien prototype 2D P0 reste sur `/p0.html`.
- Piège : `preventDefault` sur `mousedown` empêche une page affichée dans un cadre de recevoir le clavier (la maquette partagée
  était injouable) ; perdre le clavier met le jeu en pause.
- `client/index.html` + `client/src/maquette3d/` : Three.js, image calculée petite puis agrandie, contours,
  silhouette du chasseur quand il est caché. `npm run maquette3d` = page unique. Pas en ligne sur le site du jeu.
- Modèles du commerce écartés (rien de payant ; le gratuit ne convainc pas). Monstres et chasseur sont les nôtres, faits
  avec Blender en Python.
- Béhémoth : `tools/blender/behemoth.py` génère modèle, squelette (21 os) et animations `idle`, `walk`, `slam` dans
  `assets/behemoth.glb`. Écrasement : impact à 1350 ms, il cesse de viser à 900 ms.
- Essai précédent (squelette KayKit agrandi) : ses animations préparaient à peine les coups.

## Son (25/12/2026)
- Bruitages : `tools/sons/bruitages.py` (numpy, scipy, soundfile) calcule les 72 fichiers de `client/src/maquette3d/sons/` (10 s). Pour un vrai
  enregistrement : remplacer le fichier du même nom. Contrôlés par la mesure (volume, pic, graves), JAMAIS à l'oreille par Claude.
- Pièges : un choc fait surtout de graves est muet sur un petit haut-parleur (le script limite la part sous 180 Hz) ; le pic doit tomber sur
  l'impact, d'où les départs en avance dans `sounds` (`foes.ts`) et le `skip` des armes (`sons.ts`).
- **Lames et cheval refaits le 26/12/2026** (utilisateur : sabots « horribles », lames contondantes) : de vrais enregistrements CC0 (`tools/sons/sources/`), montés par `recorded()` ; `bruitages.py <dossier> recorded` ne refait qu'eux.
  Mesuré : les coups d'épée avaient 87 % d'énergie sous 300 Hz, donc un choc de masse ; maintenant 5 %, et 78 % entre 2 et 6 kHz. Galop : « tacada » (0, 100, 190 ms), un par cycle de 0,46 s. Le sifflet est supprimé, le cheval hennit.
- **Choix de l'utilisateur à l'oreille (26/12/2026, page d'écoute)** : épée et lames = « Sword sound 2 » (plus rapide aux lames, impact `touche_lames`) ; arc = notre corde et un vrai trait ; ailes, feu, cri et grognement de Vouivre =
  enregistrements. Dans le vide, l'épée n'a que l'air et le fil ; le corps du son vient à l'impact. Le Béhémoth (et les monstres qui ont sa voix) prend le même rugissement, plus grave. Les six autres familles de voix restent calculées. Lance = le même coup, bref et grave (`touche_lance`) ; galop de bruiteur gardé, préféré aux vrais chevaux.
  Sources et licences : `tools/sons/sources/LISEZMOI.md`.
- **Les monstres ne crient plus à chaque attaque** (même demande) : cri à l'entrée, à la rage, à la mort ; sinon un grognement toutes les 12 à 20 s au plus (`mutter` de `main.ts`), le tout à 60 % du volume. Une attaque sans autre signal
  que sa voix garde une prise de souffle. Mesuré sur 8 monstres : 5 ou 6 voix pour environ 20 attaques en 2 min, contre une par attaque.
- Sons des chasseurs déduits de leur état (`heroSounds`) : ils valent aussi pour un allié en réseau.
- Musique : « Rising Sun March », de l'utilisateur (Suno). Déposer un fichier dans `client/src/maquette3d/musique/` suffit (le premier est
  joué) ; retirer d'abord ses métadonnées, le dépôt et le site sont publics.

## Coop, 1 à 4 joueurs (25/12/2026)
- Un salon = un code de 4 lettres ou un lien `?salon=CODE`. N'importe qui choisit le monstre et lance. Rejoindre en plein combat marche.
- Le serveur (`server/src/rooms.ts`) tient le monstre, ses PV, les vies et les relèves. Chaque page tient SON chasseur et juge si elle est
  touchée : la latence ne vole jamais une roulade (choix du handover). Triche possible, assumée. Messages : `shared/src/protocol.ts`, JSON,
  30/s ; changer `PROTOCOL` à chaque changement incompatible.
- Le monstre suit les mêmes règles seul (dans la page) et en ligne : `shared/src/boss.ts`, fiches `content/bosses.ts`. Cible : proche ou
  qui frappe fort, avec un peu de hasard. PV x 1 / 1,7 / 2,4 / 3 selon le nombre de joueurs AU DÉPART.
- Pas de dégâts entre alliés, mais on se pousse (demande de l'utilisateur) : corps contre corps, roulade (2 m), coups d'arme (0,25 à 4 m selon les
  dégâts, 3 m pour la charge d'épaule), trois fois moins derrière l'écu ; une roulade esquive la poussée. Règles : `shared/src/coop.ts`.
- À terre : 15 s pour être relevé (allié à 2,2 m, F tenu 2,5 s, 40 PV), sinon une des 3 vies d'équipe et retour à distance. Tous à terre :
  une vie. Menu ouvert en ligne : le combat continue. L'arrêt à l'impact ne fige que soi.
- `node tools/coop.mjs [latence ajoutée] [captures]` : deux vraies pages et un vrai serveur. `?retard=100` simule la latence dans la page.
  Mesuré à 100 et 200 ms : attaques au même instant chez les deux (2 à 7 ms en médiane, 24 ms au pire), roulades réussies à l'écran jamais touchées.
- Pièges : une page sans carte graphique dessine en 200 ms et fausse toute mesure de réseau (l'outil limite le dessin) ; deux corps qui se
  voient en retard se traversent sans un « cœur dur » (`softDepth`) ; un message en retard décale l'horloge (on garde le plus rapide).
- En développement : `npm run server` dans un terminal, `npm run dev` dans un autre.
- Pas encore vérifié : à 3 ou 4 vrais joueurs, à travers Internet, l'équilibrage des PV à plusieurs.

## P0 (hors ligne, 2D, formes simples)
`npm install` puis `npm run dev` -> http://localhost:5180 (Node >= 22.18). `npm test`, `npm run typecheck`,
`npm run windows` (à quels instants la roulade évite chaque attaque).

- `shared/src/content/` : valeurs de jeu (`hunter.ts` : personnage et coups ; `brute.ts` : boss et attaques).
- `shared/src/hunter.ts`, `world.ts` : règles, à 60 ticks/s, sans affichage ni horloge. `shapes.ts` : zones de touche.
- `shared/tools/robot.ts` : robot qui vérifie que chaque attaque est évitable avec 250 ms de réaction.
- `client/` : PixiJS. Arrêt à l'impact et secousse sont côté client (au réseau, ils ne doivent pas figer les autres).
- Écart au handover : saut écrasant annoncé 1 200 ms (et non 900) et rayon 100 px. À 900 ms, il restait 77 px de
  marche après réaction pour sortir d'une zone qui en demande 126.

## Projectiles et cible (25/12/2026)
- Demande de l'utilisateur : attaques à distance, plus de coups pour la Vouivre, cible qui change un peu au hasard.
- `shared/src/shots.ts` : un projectile = son départ + son âge. Le serveur les tient (`Boss.shots`), chaque page juge si elle est touchée. Une
  attaque à distance se décrit dans sa fiche (`shoots`). Dessin : `client/src/maquette3d/feu.ts` ; ce qu'on voit est ce qui brûle.
- Cible : après chaque attaque, 30 % de chances d'en prendre une autre au hasard, même loin. Avant, un joueur à 24 m n'était JAMAIS
  visé si un autre était au contact ; maintenant 23 à 29 % des attaques. Au-delà de 14 m, sa pause passe 2,5 fois plus vite.
- Mesuré : tout reste évitable avec 250 ms de réaction (marge la plus courte : 117 ms, boule à 13 m, à bout portant). Combat du robot :
  100 à 140 s. En coop à 200 ms de latence : mêmes boules à 0,3 m et 10 ms près chez les deux.
- `node tools/coop.mjs 100 - feu` vérifie projectiles et étourdissement à deux.

## Parties cassables de la Vouivre (25/12/2026)
| Partie (zone) | À lui infliger | Une fois cassée |
|---|---|---|
| Cornes (`tête`) | 20 % des PV de départ | la tête encaisse x 1,75 au lieu de x 1,5 |
| Ailes (`ailes`) | 10 % | plus de piqué (`dive`) |
| Queue (`queue`) | 10 % | tranchée : son cleave ne porte plus qu'à 9,5 m au lieu de 14 ; le bout reste au sol |

- Casser coupe son attaque et le fait chanceler 2,6 s (`BREAK_MS`), sans compter comme un étourdissement ; en vol, il ne tombe pas.
- Une lame qui touche plusieurs zones compte pour la tête, sinon pour une partie encore à casser, sinon pour le corps : on casse ce qu'on vise.
- Règles : `parts` et `broken` dans la fiche (`content/bosses.ts`), `Boss.wear` (`boss.ts`), tests dans `shared/test/parts.test.ts`. En coop, le
  serveur tient l'usure (`PROTOCOL` = 3).
- Modèle : `layer('queue')` et `layer('queue_casse')` dans `kit.py` font deux maillages ; la page montre l'un, puis l'autre (`breaks` dans
  `foes.ts`). `breakOff` (`scene.ts`) fige les morceaux qui tombent.
- Mesuré au robot (`node tools/duel.mjs vouivre lames 150 queue` : il vise la queue) : queue en 18 à 109 s, ailes en 28 à 150 s, cornes en 28 à
  130 s. Sans viser, la queue casse presque toujours avant la fin (36 à 150 s), les cornes surtout à la lance. Toutes les attaques restent évitables, queue tranchée comprise.

## Effets animés (25/12/2026)
- Planches libres reprises du projet Commandants (CC0 et MIT) : `client/src/maquette3d/effets/`, licences dans `client/public/credits.txt` (lien
  dans le menu ; la licence MIT oblige à la garder). Affichage : `effets.ts`, un pixel de planche = un pixel du jeu.
- Restent faits en code : boules, braises, jet de feu et trace de la lame, car ce qu'on voit doit être exactement ce qui touche.
- Une planche est une image tournée vers la caméra : si elle contient un bout de sol (anneau, gravats, sceau), elle décolle du sol dès que la
  vue s'abaisse. Les planches ne servent donc plus que pour ce qui n'a pas de sol : éclats, coup critique, écu, soin.
- D'autres planches triées attendent dans Commandants (`client/public/vfx/`) : foudre, glace, poison, tourbillon de feu, sceaux… pour de futurs monstres.

## Une signature par attaque (25/12/2026, en attente d'avis)
Demande de l'utilisateur : reconnaître l'attaque à son effet, et plus rien en l'air avec la caméra basse. Avant, morsure, piqué, ruée et rage jouaient
la même planche (`gravats`), et le coup de queue rien.
| Vouivre | Ce qu'on voit | Béhémoth | Ce qu'on voit |
|---|---|---|---|
| Coup de queue | arc ivoire, sol rayé | Poings | deux cratères, gros cailloux |
| Morsure | empreinte de crocs rouge | Queue | arc brun, cailloux |
| Battement d'ailes | anneaux et traits de vent blancs | Piétinement | anneaux au sol, le dernier orange |
| Piqué | cratère, fentes, cailloux | Charge | mur de poussière, sillons |
| Ruée | longue traînée de poussière, sillons | | |
| Braises, souffle, pluie | éclair de gueule ; sol noirci ; gerbe vers le ciel et explosions | | |
| Cri de rage | ondes rouges qui sortent de la gueule | | |
- `signatures.ts` : la table (instants pris dans les fiches ; une attaque sans signature arrête la page au chargement). `volumes.ts` : le moteur
  (cailloux, poussière, flammes, traits, anneaux, marques, traînées), en vrais objets de la scène, justes sous tous les angles.
- L'anneau du battement et ceux du Béhémoth s'arrêtent au bord de ce qui touche. Les marques au sol, elles, sont un souvenir : elles ne blessent pas.
- Traînée lumineuse des armes (26/12/2026, `traine.ts`) : à la POINTE seulement, sur tous les coups de lame pour l'instant (à trier après la refonte des
  armes, dans `Trails.follow`), pour moi et les alliés, mobile compris. Couleur de l'élément ou de l'altération, blanc sinon ; elle ne change plus avec
  la charge, que la lame montre déjà. Réglages par type : `LOOKS`. Un seul maillage pour tous. L'arc n'en a pas : ses flèches ont la leur.
  `node tools/traine.mjs [dossier] [armes]` : captures et contrôles.
- `node tools/effets.mjs [dossier] [monstre] [attaques] [inclinaison] [largeur] [rotation]` : captures et contrôles, 15 s.

## Caméra libre à la souris (25/12/2026)
- La souris fait tourner la vue autour du chasseur, de presque à la verticale (78°) jusqu'à regarder vers le ciel (-62° ; à moins de 1,7 m de la caméra, le chasseur n'est plus dessiné), en perspective.
  Il avance et frappe par rapport à la vue. Vue ÉPAULE fixe depuis le 27/12/2026 (l'utilisateur : dézoomer cassait l'immersion, et le premier essai à 20 m de large restait « beaucoup trop loin ») :
  4 m derrière lui (`VIEW` 7 m de large), 0,95 m vers la droite (`SIDE`), angle ouvert à 60°. À cheval : plus haut et 1,4 fois plus loin. Même vue dans le bourg. « Vue fixe, la souris vise » garde 42 m.
- Un morceau de monstre entre la caméra et lui : `View.clear` ne dessine plus ce qui est plus près qu'elle de son dos. Monstre hors de l'image : repère au bord (`#threat`, en bas = derrière lui), rouge et plus gros dès qu'il attaque.
- Le regard de l'arc part de la hauteur du chasseur, pas de la caméra : elle est parfois DANS le monstre.
- Menu : sensibilité, ou « Vue fixe, la souris vise » (l'ancienne visée ; W et X y tournent la caméra).
- Elle ne passe pas sous le sol : en vue très basse elle se rapproche du chasseur au lieu de descendre (0,5 m de haut au moins).
  Elle ne contourne pas les monstres : elle peut encore entrer dans leur corps.
- Le navigateur « capture » la souris (Pointer Lock). S'il refuse, on vise au curseur ; un clic dans l'image redemande.
- Fluidité (`camera.ts`) : mouvements amortis, et personnages dessinés entre deux pas des règles (`between`, `blend` dans `scene.ts`) :
  affichage seulement, avec un retard d'un pas au plus (17 ms).
- Décor (`buildHorizon`) : ciel, montagnes, tours, brume. Le dallage est une image et non plus des dalles en relief (elles scintilleraient de loin).
- `node tools/camera.mjs` vérifie les commandes, les butées, le sol, et mesure l'à-coup du défilement en sprint (moins de 1,2 pixel à 60 Hz ;
  6,3 avant la caméra à la souris).

## Équipement : décisions (25/12/2026)
- L'arme donne le style de jeu ; chaque pièce d'armure donne UN SORT (comme dans Albion) et peu de statistiques.
- Butin : les parties cassées du monstre donnent des matériaux, sans hasard ; 2 ou 3 matériaux par pièce à fabriquer.
- Sauvegarde dans le navigateur pour commencer.
- Quatrième classe : archer. La Vouivre devra l'inquiéter : attaques à distance et charges plus fréquentes. On finit la Vouivre avant les autres.
- Ordre : trois sorts (fait), caméra libre (fait), archer (fait), matériaux (fait), fabrication et écran d'équipement (fait).

## Matériaux (25/12/2026, en attente d'avis)
- Cornes cassées : 2 cornes. Ailes : 2 membranes. Queue : 1 aiguillon. Vouivre terrassée : 3 écailles. Béhémoth terrassé : 3 cuirs. Pas de hasard.
  Quantités dans les fiches (`gives`, `trophy` de `bosses.ts`), noms dans `content/materials.ts` : à régler avec les recettes.
- Une partie cassée paie tout de suite et reste acquise si le combat est perdu. L'entraînement ne donne rien.
- En coop, chacun reçoit tout ; qui arrive en cours de combat ne touche pas ce qui était déjà cassé, mais touche la victoire.
- Règles : `shared/src/loot.ts`. Sac : `client/src/maquette3d/sac.ts`, dans le navigateur (`localStorage`, clé `sac`, format versionné). Il ne suit
  d'un navigateur à l'autre qu'avec un compte (voir « Comptes »), et un joueur peut le modifier : à revoir seulement si le jeu s'ouvre à des inconnus.
- `node tools/butin.mjs` vérifie tout cela dans la page ; `tools/coop.mjs 80 - feu` vérifie le butin à trois.

## Armure et équilibrage (25/12/2026, en attente d'avis)
Pièces et recettes dans `content/armor.ts`, fabrication et sauvegarde dans `loot.ts`, écran dans `sac.ts` (menu).
| Emplacement | Cuir (au départ) | Pièce de monstre (un sort, sans le bonus) | Coût |
|---|---|---|---|
| Casque | +10 d'endurance | Heaume à cornes : Rugissement | 2 cornes, 2 écailles |
| Plastron | −10 % de dégâts reçus | Cuirasse d'écailles : Écailles | 4 écailles, 1 aiguillon, 2 cuirs |
| Bottes | +5 % de vitesse | Grèves ailées : Envol | 2 membranes, 2 cuirs |
- On peut remettre le cuir à tout moment ; un changement vaut au combat suivant. Une pièce pas encore fabriquée se met « à l'essai » : entraînement seulement.
- Endurance : 80 sans bonus, 90 en cuir (avant : 100) ; elle remonte de 40 par seconde (avant : 45).
- Dégâts des chasseurs : `SLAYER.power` = 0,85, un seul réglage pour toutes les armes. L'arc paie sa charge 8 d'endurance par seconde (avant : 12),
  sinon la baisse d'endurance le pénalisait deux fois.
- Mesure au robot, en cuir, contre la Vouivre, 60 s (dégâts/s ; entre parenthèses, avant) : épée 29 à 42 (40 à 53), lames 30 à 42 (36 à 51),
  lance 35 à 44 (39 à 51), arc 19 à 42, 30 en moyenne sur 12 essais (28 à 49).

## Potions (25/12/2026, en attente d'avis)
- 10 petites (20 % de la vie) et 10 grandes (35 %) par combat, touches 1 et 2. Boire dure 2 s, arme rangée, en marchant lentement ; la vie remonte
  pendant la gorgée. Rouler coupe la gorgée, un coup reçu aussi : on garde ce qui est bu, la fiole est perdue. Rendues à chaque combat.
- Valeurs dans `content/potions.ts`, règles dans `slayer.ts`, tests dans `potions.test.ts`. `PROTOCOL` 7 (le 6 est celui du Béhémoth géant).
- Robot contre la Vouivre, 120 s : une vie perdue dans 3 essais sur 8 sans potion, 0 sur 8 avec ; 0 à 4 petites bues.

## Comptes (25/12/2026)
- Invité par défaut. Un compte (pseudo + mot de passe, pas d'adresse, donc PAS de mot de passe oublié) garde matériaux, pièces et arme sur le serveur.
  Le créer reprend la progression de l'invité ; se connecter à un compte existant laisse celle de l'invité à part dans le navigateur.
- Serveur : `server/src/accounts.ts` (SQLite, mot de passe en empreinte scrypt, sessions de 60 jours) et `api.ts` (`/api/*`, essais limités).
  Base dans `DATA_DIR` : volume Docker `barricade_data`.
- Copie de secours (`server/src/copies.ts`) : une par jour (heure universelle), relue avant d'être datée, les 7 dernières gardées dans `/data/copies/`.
  `/health` donne la date de la dernière (`copie`) : si elle a plus d'un jour, la copie échoue, voir le journal du serveur.
  Elle est sur le MÊME disque : elle ne protège pas de la perte du VPS (copie ailleurs : pas fait, endroit à choisir).
- Revenir à une copie : dans le terminal du conteneur `server` (Coolify), `ls /data/copies`, puis
  `cp /data/copies/comptes-AAAA-MM-JJ.db /data/a-restaurer.db`, puis redémarrer le service. La base remplacée reste dans `/data/boss.db.avant-…` ;
  tout ce qui a été gagné depuis la copie est perdu, comptes créés entre-temps compris.
- Page : `coffre.ts` écrit d'abord ici puis envoie ; deux appareils en même temps sont fusionnés (`merge`, `loot.ts`) ; une coupure ne perd rien.
- Le serveur croit la page sur ses gains : triche possible, assumée comme en coop.

## Menu d'équipement (25/12/2026, en attente d'avis)
Aperçu 3D (`apercu.ts`), inventaire à onglets et glisser-déposer (`sac.ts`), dessins (`icones.ts`), bloc de compte (`compte.ts`).
`node tools/equipement.mjs` vérifie menu, potions et comptes.

## Esquive qui s'use et mise à terre (25/12/2026, en attente d'avis)
Demande de l'utilisateur : on pardonnait trop avec l'esquive ; un gros coup doit renverser, sans qu'on puisse être enchaîné au sol.
- Roulades d'affilée (`TIRED`, `content/weapon.ts`) : 1re inchangée (250 ms invulnérable) ; 2e : 180 ms et 150 ms de plus pour se relever ; à partir
  de la 3e : faux pas, aucune protection, 55 % de la distance. Une seconde sans rouler et elle est de nouveau entière.
- **Traverser vraiment une attaque ne fatigue pas** : bien jouer n'est jamais puni, seul le martèlement l'est.
- Endurance vidée par une roulade : 1 s à bout de souffle (2 m/s, ni coup, ni garde, ni roulade), puis encore une roulade fatiguée.
- Mise à terre (`FELLED`, et `fells` = mètres dans les fiches de `bosses.ts`) : projeté de 4 à 9 m, 1,6 s au sol, intouchable du choc jusqu'à 0,6 s
  après s'être relevé (bourrades des alliés comprises). Toutes les attaques sauf les braises et la pluie de la Vouivre, qui font broncher (0,35 s,
  puis 0,9 s de protection au lieu de 0,4). Garde et charge d'épaule évitent la chute ; garde brisée, non. Un test vérifie que le premier coup d'une
  série protège de tous les suivants.
- Mesuré (Vouivre) : marteler la roulade protège 7 à 9 % du temps (41 à 43 % avant) et coûte 11 à 12 coups par minute (3 à 5 avant). Une roulade
  isolée garde ses marges partout. Attaques en série : 100 ms de marge au moins, sauf les trois salves de braises à la lance (50 ms), que son écu
  bloque. Robot sur 120 s : vies perdues comparables avant et après.
- `PROTOCOL` 9 (gestes `stumble`, `winded`, `felled`). Animations dans `hero.py` (`downs`), sons `chute`, `faux_pas`, `essouffle`.

## La Vouivre bouge comme une bête (25/12/2026, en attente d'avis)
Demande de l'utilisateur : qu'elle tourne moins sur elle-même, reste en place après un coup, et se retourne par saccades, une patte après l'autre.
- **Repos après un coup** (`rest` dans `bosses.ts`) : elle s'arrête à l'instant `at` pendant `ms`, en respirant, sans suivre personne : coup de queue et piqué
  1,5 s, ruée 1,2 s, souffle 1 s, morsures 0,8 s, le reste 0,5 s. `total` compte ce repos ; `clipTime` donne l'instant du clip à montrer.
- **Le coup de queue la retourne pour de bon** (`spin`) : elle finit de dos, le clip ne fait plus le second demi-tour.
- **Allure** (`gait`, absente du Béhémoth, qui pivote toujours d'un bloc) : la tête regarde d'abord (260 ms), puis des à-coups de 30 à 45° séparés
  d'arrêts inégaux (60 à 340 ms). En dessous de 24° d'écart, seule la tête bouge. Elle marche droit devant elle, en courbe, jamais de côté.
- **Visée au sol** : 40° de correction au plus depuis le début du coup (depuis la morsure précédente pour les morsures).
- **Cible dans son dos** : une fois sur deux elle se retourne, sinon elle frappe derrière elle. De loin, elle se retourne plus souvent (85 %), sinon la ruée disparaît.
- Animations `turn_L` et `turn_R` (`vouivre.py`) : un à-coup de 45°, les pattes compensent la rotation faite par le jeu avec la MÊME courbe
  (`ease` et `pivoted`) : changer l'une oblige à changer l'autre. Regard et traîne de la queue : `Actor.gaze`, sur la page.
- Coop : l'à-coup en cours voyage avec le monstre (dernier champ de `World.boss`, `PROTOCOL` 9) et chaque page le rejoue à l'heure.
- Mesuré : demi-tour en 3,5 s en médiane (2,7 à 3,9 ; 2 s avant), quart de tour en 1,5 s (1 s avant). Esquive : 72 cas sur 72 avec
  chacune des 4 armes, Béhémoth 38 sur 38 (épée, lance). Coop, 100 ms de latence : 10° d'écart entre deux pages pendant un à-coup (95 % du temps).
- Robot, 120 s, 4 combats par arme, dégâts/s avant puis après : épée 39 et 46, lames 37 et 41, lance 40 et 41, arc 42 et 44, soit +9 % en moyenne ; 3 vies
  perdues au lieu de 8 sur 16 combats. Un peu plus facile, comme attendu avec de vraies ouvertures. PV non touchés : à juger en jouant.
- Tests : `shared/test/gait.test.ts`.

## Rage de la Vouivre (25/12/2026, en attente d'avis)
**Remplacé le 26/12 : la rage va et vient, à trois seuils (voir « Lot 4 »).** Le reste tient toujours.
Sous la moitié de ses points de vie, jusqu'à la fin du combat. Fiche : `rage` dans `bosses.ts` ; tests : `shared/test/rage.test.ts`.
- **Cri de rage** (`fury`, 2,6 s) : elle finit son coup, se ramasse, se dresse ailes ouvertes et hurle à 820 ms. Sans danger : c'est l'annonce, et une ouverture.
- **Rythme** : repos après un coup à 60 %, pause entre deux attaques de 0,6 s au lieu de 1,2, à-coups 25 % plus rapides. Préparations, coups et dégâts
  NE CHANGENT PAS : les signaux appris au début du combat restent justes.
- **Enchaînements** (deux coups au plus, même cible, si elle est encore à portée) : coup de queue puis coup de queue (45 %), ruée puis coup de queue (50 %),
  battement d'ailes puis souffle (60 %). Le premier coup saute son repos ; le second laisse son ouverture. Renversé par le premier, on est debout au moins
  250 ms avant que le second touche (testé).
- Ce qui se voit : écailles incandescentes, gueule en feu, respiration haletante, « en rage » et barre orange ; trait clair à 50 % sur la barre de vie.
  Entraînement : case « En rage ».
- Règles : `paced` donne l'attaque au repos raccourci, `Boss.keep` la part gardée (0 = il enchaîne). Les deux voyagent en coop : `PROTOCOL` 10.
- Rythme mesuré : au contact, 12,7 attaques par minute contre 9,4 ; sans danger 54 % du temps contre 63 %.
- Robot, 16 combats jusqu'au bout avec et sans rage (`duel.mjs … calme`) : 133 s contre 127, 9 vies perdues contre 6. Il connaît tous les temps
  des attaques : l'écart sera plus grand pour un joueur.

## Garde parfaite (25/12/2026, en attente d'avis)
Décision : lever l'écu pile au bon moment est stressant, donc on récompense, on ne punit jamais. Seule la lance a un écu.
- **Aucun malus, à volonté** : ni endurance, ni compteur, ni repos. Le message compte la série (« GARDE PARFAITE ×3 »).
- **Le monstre est repoussé** (`parry` dans `boss.ts`, `parry` de sa fiche) : attaque coupée net, passages suivants compris ; il glisse de 1 m (0,8 m pour
  le Béhémoth) et chancelle 1,5 s au moins, toujours 1,1 s de plus que le repos qu'il aurait pris. Jauge d'étourdissement : +15 %.
- Ne se repoussent pas : projectiles, jet de flammes (`steady`), piqué, monstre à terre. L'écu protège et l'effet se voit, c'est tout.
- **Clip `reel`** : la tête est déportée de côté puis pend, à portée des lames, pendant environ 1,4 s. Elle ne doit PAS se cabrer : une première version le
  faisait, la riposte frappait le vide et la garde parfaite rapportait MOINS qu'avant (robot : 32 dégâts/s contre 43).
- **Effet** (`choc.ts`, dessiné par nous) : éclair en étoile bleu, anneau, onde au sol, étincelles vers le monstre, image figée 170 ms (100 en coop),
  secousse. Son `parfaite` refait, plus grave et plus brillant, et cri du monstre.
- Coop : la page coupe l'attaque chez elle tout de suite et envoie `parry` ; le serveur applique et prévient les alliés, qui voient l'éclat.
- Robot à la lance : 45 dégâts/s avec le recul, 43 à 45 sans : l'écart se perd dans la variation d'un combat à l'autre. Il ne se trompe jamais de moment : un joueur gagne surtout du temps sans danger.

## Blessure ouverte et Rupture (Vouivre, 25/12/2026, en attente d'avis)
Frapper la même zone (tête, ailes, queue, corps) l'entame, puis y ouvre une plaie. Un coup précis, la **Rupture** (F ou clic molette), la fait éclater, comme
le mode focus de Monster Hunter Wilds. Règles : `shared/src/wound.ts` ; valeurs : `wound` dans `bosses.ts` ; tests : `shared/test/wound.test.ts`.
- **Ouvrir** : 7 % des PV de départ sur les ailes ou la queue ; 10,5 % sur le corps (facile à toucher) et sur la tête (les coups y comptent déjà 1,5 fois :
  à 7 %, l'arc, qui ne vise qu'elle, en ouvrait 3,5 par combat). Zone délaissée 5 s : elle se remet en 10 s.
- **Ouverte** : 30 s au plus. Une seule plaie à la fois : pendant ce temps, rien d'autre ne s'entame.
- **Coup ordinaire dessus** : +30 %, mais il use la plaie. Elle se referme pour rien après 6 % des PV. Pas au premier coup : le combo qui l'ouvre la
  refermerait aussitôt, avant qu'on l'ait vue.
- **Rupture dessus** : dégâts x 6 (environ 170 à 200, plus à la tête), la partie s'use de 35 % d'un coup, attaque coupée et mini-étourdissement de 1,6 s.
  En vol, elle blesse sans le faire chanceler. Ailleurs que sur une plaie : un coup lent et moyen.
- La Rupture part après n'importe quel coup fini, une garde ou une roulade. Un coup par arme (`rupture`, clip du même nom) : estocade de l'épée, double
  morsure des lames, lance enfoncée de tout son poids, trait lourd de l'arc.
- **Cicatrice** : rouvrir la même zone demande +50 % à chaque fois. Il faut donc changer de zone.
- La lame va d'abord à la plaie, avant la tête et les parties à casser. L'usure des parties cassables compte les dégâts augmentés.
- Ce qui se voit : entaille incandescente (`plaie.ts`) qui rétrécit quand on l'use ; ligne « Rupture » dans l'aide aux combos, rouge quand une plaie est
  ouverte ; éclatement orange (`choc.ts`), « RUPTURE ! ». Sons `plaie` et `rupture`.
- F relève aussi un allié à terre : près de lui, c'est ce geste qui passe d'abord.
- Coop : le serveur tient les plaies. Si deux Ruptures arrivent ensemble, la seconde ne vaut plus qu'un coup ordinaire. `PROTOCOL` 13.
- Robot (`duel.mjs`, options `sans-rupture`, `sans-plaie`, `sans-recul`) : 1 à 4 plaies par combat, éclatées en 1 à 3 s ; environ 5 % de dégâts gagnés
  par rapport au même robot qui ne les fait pas éclater (4 combats par arme : ordre de grandeur, pas plus).

## Sorts (25/12/2026, un par pièce de monstre)
Valeurs dans `content/spells.ts`, règles dans `slayer.ts`, tests dans `spells.test.ts`.
- **Casque, touche A, Rugissement** (40 s) : +25 % de jauge d'étourdissement à moins de 14 m, immobile 0,7 s. N'étourdit jamais seul.
- **Plastron, touche E, Écailles** (25 s) : à tout moment, même en pleine charge ; pendant 2,5 s, 30 % de dégâts reçus en moins ; un coup
  interrompt normalement. Avant, elles annulaient un coup entier : trop fort.
- **Bottes, touche R, Envol** (14 s) : bond de 8 m, qui coupe n'importe quel geste, même un coup déjà parti (la roulade doit attendre) ; en l'air, on passe au-dessus de ce qui rase le sol (`low` : queue, battement d'ailes, poings
  du Béhémoth ; et la pluie de braises), pas de la morsure, des boules, du souffle ni du piqué.
- Les temps de recharge continuent à terre et après s'être relevé. À l'entraînement, 4 s au plus.
- Coop (`PROTOCOL` 4) : le cri passe par le serveur, qui tient la jauge ; écailles et bond se voient chez les alliés.
- Mesure au robot, avec les ANCIENNES Écailles (grande épée, 60 s, `tools/duel.mjs vouivre epee 60 - sorts`) : aucun gain visible. Robot qui anticipe : 51 à 60 dégâts/s
  avec sorts, 46 à 53 sans ; robot qui réagit : 32 à 36 avec, 42 à 43 sans. Étourdissements : 0 en 8 combats avec sorts, 2 en 4 sans
  (peu de combats). Il vise peu la tête, donc une jauge plus pleine lui sert peu, et il ne se sert pas de l'Envol : à juger en jouant.

## Archer et ruée de la Vouivre (25/12/2026, en attente d'avis)
- Fiche : `content/bow.ts`. Clic gauche : tir, à bander jusqu'à 3 niveaux en marchant (use l'endurance), puis trois flèches. Clic droit : salve
  en reculant, pour le contact ; pendant un enchaînement, trait perforant (jusqu'à 5 touches dans la longueur du corps). Carquois, enduits et traçante : voir « Arc, refonte ».
- Bonne distance : 9 à 19 m, +30 % ; plus près −20 %, puis ça tombe jusqu'à 0,4 fois. Le viseur est doré quand la cible y est.
- Règles : `shared/src/arrows.ts` (vol en 3D, contre les parties du monstre vues comme des boules). Chaque page calcule ses flèches ; celles des
  alliés sont dessinées sans blesser. Dessin : `client/src/maquette3d/fleches.ts`. Modèle : `tools/blender/arc.py`.
- Visée : ce que montre le milieu de l'écran (ou le curseur en vue fixe). S'il ne montre pas le monstre mais qu'il est droit devant, la flèche
  cherche sa hauteur toute seule. `node tools/visee.mjs` tire avec la vraie souris et vérifie la partie touchée, aussi en vol.
- Ruée (`charge`, champ `rush` d'une fiche d'attaque) : 13 à 42 m, crie, se ramasse, galope tout droit et finit 6 m derrière sa cible. Elle peut
  faire demi-tour (à-coups plus vifs) et recommencer, trois ruées au plus. Encore possible ailes brisées. Pendant la ruée son corps ne repousse pas : elle passe.
- Mesuré : à 16 ou 22 m, 42 à 45 % de ses attaques sont des ruées ; au contact, 2 %. Marge pour rouler de côté : 200 ms à 14 m, plus au-delà.
- Robot, 90 s : arc 28 à 49 dégâts/s et touché 4 à 9 fois ; sur 60 s, épée 40 à 53, lames 36 à 51, lance 39 à 51, touchées 0 à 3 fois. Le hasard
  pèse lourd. Le robot bande peu à fond : à juger en jouant.
- Coop (`PROTOCOL` 5, la pose porte la hauteur de visée) : ruée à 0,5 m près entre deux pages à 80 ms de latence, 0,9 m à 200 ms ; toutes les flèches d’un allié se voient (`relay`).

## Affichage du combat (25/12/2026)
- Aide aux combos en haut à droite : coup en cours, puis ce que feront clic gauche, clic droit et roulade, et la suite après eux. Une ligne
  allumée = possible tout de suite. Elle lit les règles (`options` dans `slayer.ts`) ; un test vérifie que ce qu'elle annonce est ce qui part.
- Points de vie et endurance centrés en bas : les barres se vident des deux bords vers le centre. Messages pressants juste au-dessus.

## Mécaniques Monster Hunter : plan (25/12/2026)
Recherche et sources : `docs/MONSTER_HUNTER.md` (wikis Fextralife lus ; monsterhunterwiki.org bloqué par Cloudflare, Wilds non lu).
Ordre retenu, un pas testable à la fois :
1. **FAIT, branché** : étourdissement en deux étapes (`shared/src/stagger.ts`). Une jauge se remplit sous
   les dégâts, les coups dans le dos comptent 1,5 fois ; une fois pleine, seul un coup à la tête étourdit (5 s) ;
   chaque étourdissement suivant demande +50 % de dégâts. Rien ne se dissipe avec le temps.
   - Seuil = 15 % des PV de départ (donc plus haut à plusieurs). Mesuré au robot : 0 à 3 par combat contre la Vouivre, 2 contre le
     Béhémoth. À 7,5 s comme dans Monster Hunter, le Béhémoth passait la moitié du combat au sol : d'où 5 s.
   - Coupe l'attaque en cours, jamais en vol. Le dos est lu sur le modèle (`behind()` dans `main.ts`) : après un cleave, il le montre
     vraiment. La page dit au serveur tête ou dos (`hit`), le serveur tient la jauge.
   - Clip `stun` : chute 1 s, 2 s en boucle, relevée 1 s ; la durée se règle donc sans refaire le modèle.
2. **Armure réelle** : le coup `tackle` de la grande épée (et ses équivalents) ne se fait pas interrompre, sans
   invulnérabilité. Déjà en partie (`armor: true`) ; à vérifier qu'il ne recule pas.
3. **FAIT (Vouivre)** : parties cassables, voir la section suivante. Le Béhémoth n'en a pas.
4. **FAIT (Vouivre)** : blessure ouverte, voir la section « Blessure ouverte et Rupture ». Le Béhémoth n'en a pas.
5. **FAIT** : garde parfaite récompensée, voir la section « Garde parfaite ». Le compteur qui la rendait plus rare est REFUSÉ.
6. **Coups d'arme qui désaxent (offset)** : réservés à certaines armes.
7. **Piège qui immobilise** : FAIT, voir « Pièges et capture ».
8. **Capture** : FAITE, même endroit.

Un seul recul du monstre : celui de la garde parfaite, demandé exprès. Les coups ordinaires ne le poussent pas.

## Pas encore fait
Phases. Attaque à distance du Béhémoth (il n'a toujours qu'une attaque).
Parties cassables du Béhémoth.
Barricade a été effacé le 24/12/2026 (accord de l'utilisateur) : P0 est en ligne à sa place.

Critère de sortie de P0 : « ça pèse et les coups reçus sont justes » (à juger en jouant).

## Reprise : lisibilité du chasseur, armes, hitbox (25/12/2026)
À lire d'abord. Référence du jeu discuté : Burn Nor Blaze (Kuro Games,
annoncé le 3/12/2026), pas Burner Blaze / CroGames (vidéo non lue : youtube.com hors liste autorisée).

Problème, tel que l'utilisateur l'a précisé : ce n'est PAS la taille du chasseur dans l'arène. On ne distingue pas quelles
armes ni quelles pièces d'équipement il porte. Le style pixelisé est voulu ; il doit rester.

Confirmé par l'utilisateur :
1. Étape 1, d'abord : LISIBILITÉ du personnage (rendu, sans toucher aux règles). Cause probable, à vérifier : l'image est
   calculée petite puis agrandie (voir plus haut, « Maquette 3D »). Juger par une capture à l'échelle réelle.
2. Liberté cosmétique et distinction entre les équipements portés (suite de l'étape 1).
3. Armes plus grosses (étape 2 : modèles Blender et fixation à la main).
4. Hitbox un peu plus grande (étape 3). TEST D'ABORD SUR L'ÉPÉE, puis extension aux autres armes (lames, lance) une fois validé.
5. PLUS TARD (pas maintenant) : monstres beaucoup plus gros ; le Vouivre devient l'un des PLUS PETITS mobs ; arène agrandie au besoin.

NON confirmé : la valeur de hitbox proposée (+10 à 15 %). À décider avec l'utilisateur avant l'étape 3.

ÉTAPE 1 FAITE, finesse VALIDÉE par l'utilisateur (rendu seul, aucune règle touchée). Cause vérifiée par capture en 1920 x 1080 : chasseur de 23 pixels de
haut, et le contour noircissait les pixels du modèle lui-même (pointe d'épée et hampe de lance disparaissaient dans le sol).
- Contour posé AUTOUR des objets, plus dessus (`createPixelRenderer`, `scene.ts`) ; vaut aussi pour les monstres.
- Pixels « Fins » par défaut (`index.html`) : 34 pixels de haut. Réglage toujours dans F2. Caméra inchangée.
- `node tools/lisibilite.mjs <dossier> ['{"res":"480"}']` : captures des trois chasseurs, arme rangée et sortie, et mesure en pixels.

ÉTAPE 2 FAITE. DÉCIDÉ par l'utilisateur : un seul type de corps pour tous, celui du guerrier à la grande épée ; plus d'archétypes
d'animaux (renard et sanglier retirés). Les chasseurs se distinguent par leur équipement.
- `hero.py` : `body()` = le corps commun (plus `bracer()`, `scarf()`) ; `chasseur.py`, `lames.py`, `lance.py` = l'équipement et les coups.
- (Tenues de cette étape remplacées : voir ALLURE DES CHASSEURS ci-dessous.)
- Aciers éclaircis. La silhouette « caché » ne se déclenche plus quand un pied s'enfonce dans le sol.
- Pas fait : changer une pièce d'équipement en jeu (chaque arme a sa tenue fixe).

ALLURE DES CHASSEURS, refaite d'après quatre images de l'utilisateur (inspiration, pas de copie), EN ATTENTE d'avis. Modèles seuls : même corps, même
squelette, mêmes coups, mêmes portées. On n'a gardé que ce qui se lit à 34 pixels de haut : silhouette, masses de couleur, matières.
- Grande épée : manteau clair à doublure bleue, yeux bandés de bleu, deux longues couettes brun-orange, épaules bouffantes, fourrure, cuivre.
- Lames : carré court à mèche claire, tenue sombre et veste olive, énormes manchettes de cuir, foulard sarcelle, lames de bronze à anneau.
- Arc : longs cheveux clairs, coiffe marine à croissant d'or, blouse blanche, gant marine au bras d'arc, corset, jupe bleu pâle.
- Lance : le rempart, armure-forteresse à épaules et gantelets énormes, heaume-tour, cœur et yeux de braise, cape déchirée.
- `hero.py` : pièces partagées `block()`, `ring()`, `fur()`, `face()`, `locks()`. Les os d'écharpe portent la chevelure (épée, arc) ou la cape (lance).

ÉTAPE 3, armes plus grosses, EN ATTENTE d'avis (modèles seuls, aucune règle touchée) : de la poignée à la pointe, épée 2,0 -> 2,5 m, lames 1,2 -> 1,55,
lance 2,3 -> 2,95 ; lames et fer environ 1,5 fois plus larges, écu 1,14 fois plus grand.
- `grow()` agrandit à partir de la garde, la poignée ne bouge pas. `tips` (`Hero`) : l'arme se redresse plutôt que d'entrer dans le sol.
- `node tools/allonge.mjs` : distance de la pointe pendant chaque frappe, contre `reach`. Avant, l'arme visible s'arrêtait 0,3 à 1,2 m avant la portée.
- Maintenant l'épée DÉPASSE un peu sa portée : dégainée et entaille 0,3 m, vraie entaille 0,2 m, balayage et remontée moins de 0,1 m. Proposé pour la hitbox
  (étape suivante) : `reach` = ce qu'on voit, soit 3,1 -> 3,4 ; 3,4 -> 3,6 ; 2,9 -> 3 ; 3 -> 3,1. La ruée à la lance dépasse de 0,4 m ; ses estocs restent 0,4 m trop courts.

FUSION de `main` (caméra en perspective, sorts, archer) et ARCHER REFAIT, EN ATTENTE d'avis :
- Archer sur `body()` : manteau et cape violets, tête nue, cheveux roux, bandeau doré ; plus de chouette. Arc 1,2 fois plus grand, temps des clips inchangés.
- Contour « autour » porté dans la vue en perspective : pente du sol retirée, trait dosé selon la distance de l'objet et non du fond.
- Un modèle de chasseur vient toujours de son script : en cas de conflit sur un `.glb`, fusionner les `.py` puis régénérer.
- `lisibilite.mjs` photographie aussi l'archer. L'arc n'a pas de `reach` : l'étape hitbox ne le concerne pas.

ÉTAPE 4, hitbox de l'épée (demandée par l'utilisateur, à juger en jouant) : `reach` suit la pointe visible. Entailles 3,1 -> 3,4 ; vraie entaille 3,4 -> 3,6 ;
balayage 2,9 -> 3 ; remontée 3 -> 3,1 ; entaille puissante inchangée. Lance : modèle allongé de 2,95 à 3,35 m, les estocs arrivent où la règle le dit ;
riposte 4,6 -> 4,4, ruée 3,6 -> 4,2. Lames : deux premières entailles 2,2 -> 2,05. Mesure : `tools/allonge.mjs`.

ARC, DÉCIDÉ par l'utilisateur : tir tendu sans aucune chute (c'était déjà la règle), avec un temps de vol, et une portée maximale signalée.
- Flèches deux fois plus rapides (55 -> 110 m/s, trait 75 -> 140, salve 48 -> 90). Portée 48 -> 36 m (salve 22) : valeur PROVISOIRE.
- Au-delà : viseur rouge, barré, « hors de portée » ; la flèche s'amincit sur ses 5 derniers mètres et disparaît sans toucher.
- Deux défauts du jeu, mesurés en rejouant `visee.mjs` sur l'ancienne version. (1) La caméra ne montait qu'à 32° : à 9 m la tête restait hors du viseur, la flèche
  allait dans le corps. Limite portée à 62°. (2) Une tête dressée au-dessus du chasseur était écartée comme « derrière lui » (viseur sur la tête, corps touché, à 11 m) :
  `bowSight` fait maintenant ce tri à plat.
- Et trois défauts de l'outil `visee.mjs` : attaque au hasard en début de combat (poses différentes à chaque passage), souris tournée à l'envers quand la cible passait
  derrière la caméra, cas hérités du précédent. Il teste 25 cas en 11 s, dont chaque attaque de la Vouivre à 9 et 14 m.

ÉTAPE 5, monstres plus gros, EN ATTENTE d'avis : la taille est maintenant dans la fiche de chaque monstre (`size`, `pace`, `turn` dans `bosses.ts`).
- La Vouivre ne change pas (27 m) et devient la plus petite. Béhémoth x 3 : 39 m de long, 18 m de haut, 31 m cabré. Il marche au ralenti et se retourne deux fois
  moins vite (0,8 rad/s) : on peut passer dans son dos. Il ne frappe que devant lui, jusqu'à 21 m.
- Où frapper : tête hors d'atteinte (plus de 8 m), sauf environ 1 s au sol après son coup de poings, et étourdi. Sinon les pattes. Arc : tout le corps.
- Mesuré : roulade 167 ms de marge à toutes les places, garde parfaite 150 ms. Robot : lance 1 min 30, lames 2 min 06 à 2 min 43, arc 1 min, épée 4 min 28 (il ne va
  pas chercher les pattes arrière : pessimiste). Avant : 34 à 40 s. Taille validée par l'utilisateur.
- Trois attaques ajoutées (à juger en jouant), une par place : queue (derrière, 30 dégâts ; refuge : collé à ses pattes arrière), piétinement (dessous, 3 x 22 : poing
  gauche, poing droit, puis tout autour à 13 m), charge (de 36 à 60 m, 35 ; jamais sur qui vient d'arriver, à 33 m). La charge fait 25 m de front : fuir de côté ne marche pas, il faut rouler VERS lui.
  Seul l'avant blesse, on passe sous son ventre. Marge de roulade après 250 ms de réaction : 150 à 217 ms selon l'attaque (meilleure direction).
- Robot avec les quatre attaques : épée 1 min 46 à 2 min 11, lames 2 min à 2 min 40, lance environ 1 min 50, arc 1 min 10. Il ne passe jamais derrière : la queue
  n'est jugée que par `dodge.mjs` et les tests.
- Arène inchangée (182 m) : elle fait encore 4,7 fois sa longueur. Le Long n'a toujours pas de combat.

Mesures faites (fichiers `.glb`, boîtes englobantes, en supposant 1 unité = 1 m, cohérent avec 12 m et 27 m ci-dessus) :
- Chasseur : 2,44 m de haut, 1,55 m de large. Pas de mise à l'échelle du chasseur dans `main.ts`.
- Béhémoth : 5,59 × 8,74 unités, soit environ 7,8 × 12 m avec le facteur 1,39 de `size()`.
- Vouivre : 19,51 unités, soit environ 27 m avec le même facteur.
- Donc la taille du chasseur n'est pas le problème ; l'écart vient du rapport avec les monstres et de la lisibilité.

Modèle suivant : l'utilisateur passe à un modèle plus puissant pour la suite.

## ARSENAL ET INVENTAIRE (25/12/2026, EN ATTENTE d'avis)
Demandé : plus d'armes, même façon de jouer, allures différentes et de plus en plus fortes ; de vraies icônes ; un menu avec de vrais objets.
- 20 armes : 4 types x 5 niveaux (`shared/src/content/arsenal.ts`). Un modèle garde coups, portée et durées de son type ; seule sa
  force change : 100, 112, 125, 140, 160 d'attaque (`Kit.power`). Niveau 1 offert, 2 Béhémoth, 3 Vouivre, 4 le Long, 5 la Bête céleste.
- Niveaux 4 et 5 : fabricables depuis que le Long et la Bête céleste se combattent (voir la fin du document).
  « Bête céleste » est un nom provisoire.
- Sauvegardes : `weapon` et `made` portent des identifiants d'armes ; ceux d'avant (`epee`, `lance`...) sont les armes de niveau 1.
  En salon, chacun annonce son modèle (PROTOCOL 12), les alliés le voient. Le serveur ne vérifie pas qu'il le possède.
- Modèles : `tools/blender/armes.py` → `armes.glb` (et `objets.glb`, pour les icônes seulement). `client/src/maquette3d/armes.ts` découpe
  l'arme d'origine du chasseur et accroche l'autre aux mêmes os : pas besoin de refaire les chasseurs. La corde et la flèche restent.
- Icônes : `node tools/icones.mjs` photographie les modèles dans le rendu du jeu (40 pixels, `assets/icones.png`). À relancer après tout
  changement d'arme ou d'objet.
- Menu (`sac.ts`) : un clic montre la fiche, un double clic ou un glisser équipe ; ce qu'on n'a pas se met à l'essai.
- Pas mesuré : la durée des combats avec les armes de niveau 2 et 3. En théorie 11 % et 20 % plus courts.

## ARMURES ET ACCESSOIRES (25/12/2026, EN ATTENTE d'avis)
Demandé : des armures dans les mêmes matériaux que les armes, comme Monster Hunter ; des accessoires ; un menu qui ne bouge plus.
- 5 panoplies x 3 pièces (`armor.ts`), même monstre et même niveau que les armes. Défense : 1 point = 1 % de dégâts reçus en moins.
  Les trois pièces du même monstre donnent un bonus en plus.

| Panoplie | Défense (casque, plastron, bottes) | Chaque pièce | Les trois ensemble |
|---|---|---|---|
| Cuir, au départ (inchangé) | 0, 10, 0 | +10 d'endurance, rien, +5 % de vitesse | rien |
| Béhémoth | 6, 12, 6 | +10, +10, +5 d'endurance ; aucun sort | l'endurance revient 15 % plus vite |
| Vouivre | 4, 9, 4 (avant : 0) | son sort | les potions rendent 20 % de plus |
| Long | 6, 13, 6 | son sort, sorts 8 % plus rapides | +6 % de vitesse |
| Céleste | 8, 16, 8 | son sort, +3 % d'attaque | +6 % d'attaque |

- 20 accessoires (`trinkets.ts`) : un anneau (force ou souffle) et une amulette (vie ou esprit), 5 niveaux chacun. Rien au départ ; on peut les retirer.
  Force +2 à +10 % d'attaque ; souffle +5 à +30 d'endurance ; vie : potions +10 à +60 % ; esprit : sorts 5 à 30 % plus rapides.
- Les pièces se voient sur le chasseur et sur les alliés. `tools/blender/armures.py` → `armures.glb`, posées sur le corps commun ; `armes.ts` découpe
  la tenue d'origine par endroit du corps. Restent propres à chaque chasseur : cheveux et capes, avant-bras, bassin et cuisses.
  Le cuir garde la tenue d'origine, donc son icône ne ressemble pas à ce qui est porté. Les accessoires ne se voient qu'au menu.
- En salon, chacun annonce aussi ses trois pièces (PROTOCOL 13). Plafond de dégâts d'un coup au serveur : 1300 (3000 depuis la refonte de l'épée).
- Menu : autour du chasseur, l'image seule, sans texte ; au survol, un panneau (image, titre, stats). Potions retirées du menu : tout le monde
  les a. Emplacements et fiche ont une taille fixe ; `tools/equipement.mjs` parcourt toutes les fiches et vérifie que rien ne bouge.
- Pas mesuré : l'effet sur la durée et la difficulté des combats. Équipement maximal céleste : 1,27 fois plus d'attaque, à arme égale.

## ÉLÉMENTS, 25 ARMES, 25 MONSTRES (nuit du 25 au 26/12/2026, EN LIGNE le 26, EN ATTENTE d'avis)
Demandé : éléments et altérations sur les armes comme dans Monster Hunter, environ 25 armes hors de la grille des niveaux, jusqu'à 25 monstres
distincts et animés, dont les parties cassées servent à fabriquer des armes précises.
- **Éléments** (feu, eau, foudre, glace, dragon) et **altérations** (poison, paralysie, sommeil, explosion) : `shared/src/content/elements.ts` (chiffres) et
  `shared/src/ailments.ts` (règles). Comme dans Monster Hunter : le dixième du chiffre de la fiche compte à chaque coup, la faiblesse va de 0 à 3 étoiles, une altération
  s'accumule (un coup de lame sur trois, chaque flèche) et son seuil monte à chaque fois. Les sensibilités de chaque monstre, les plafonds et la décroissance sont NOS valeurs.
  Pas fait : les fléaux élémentaires sur le chasseur (brûlure, givre).
- **Monstres** : un fichier par monstre et par métier, mode d'emploi dans [MONSTRES.md](MONSTRES.md). Modèle téléchargé seulement quand on choisit le monstre.
  Menu : une grille de portraits (du moins au plus résistant) et une fiche avec faiblesses et butin.
- **Armes de monstre** (`PRIZES` dans `arsenal.ts`, modèles dans `tools/blender/trophees.py`) : 25, chacune tirée d'un monstre et payée avec son trophée et ses parties cassées.
  La grille est inchangée. À rareté égale, une arme à élément a un peu moins de force ; une arme sans élément en a plus (tests).
- **Voix** : sept familles de cris fabriquées par synthèse (`tools/sons/bruitages.py`), jouées plus ou moins grave selon le monstre. PERSONNE ne les a encore écoutées.
- **Durée des combats**, épée de départ, robot `tools/duel.mjs` (4 combats par monstre, tous gagnés ; un très bon joueur, pas un humain) : Crapaud 46 s ; Karkinos 65 ;
  Basilic, Tisseuse, Cocatrix, Minotaure, Treant 75 à 78 ; Tigre, Salamandre, Griffon, Mammouth, Scorpion, Strige 84 à 99 ; Golem, Tortue, Ver, Méduse, Mante, Cyclope, Long
  104 à 120 ; Hydre, Astre, Cerbère, Phénix, Spectre 131 à 142. Repères : Béhémoth 129, Vouivre 136. Les points de vie ont été réglés là-dessus.
- **Têtes à portée** : Cyclope, Golem, Méduse, Spectre, Strige et Treant ne baissaient jamais la tête à hauteur d'épée, donc pas d'étourdissement possible à l'épée. Ils se courbent
  maintenant après deux de leurs attaques (`b.bows` dans leur script Blender). Contrôle : `node tools/portee.mjs`.
- À deux joueurs, `node tools/meute.mjs` ouvre le combat contre chacun des 25, casse toutes les parties, empoisonne, gagne et compte le butin des deux.
- Pas mesuré : la difficulté pour un humain, les combats avec les armes à élément, l'esquive avec une autre arme que l'épée (l'invincibilité de la roulade est la même pour toutes).

## TÉLÉPHONE (EN LIGNE le 26/12/2026, EN ATTENTE d'avis)
- **Détection** : le DOIGT, pas la taille de l'écran. `pointer: coarse` au chargement, puis le dernier appui décide (toucher = boutons, clic de souris = clavier et souris) : tablettes et PC
  tactiles compris. La TAILLE (moins de 560 px de haut) ne change que la mise en page du menu. Tout est dans `client/src/maquette3d/tactile.ts` et la fin du CSS de `index.html`.
- **Main gauche** : joystick flottant, posé où le pouce touche (42 % gauche de l'écran). Poussé à plus de 92 px pendant 0,18 s : course, arme rangée (loin exprès, pour ne pas ranger l'arme par accident).
- **Main droite** : gros bouton = clic gauche, petit = clic droit, plus roulade, Rupture (qui devient « Relever » près d'un allié) et les sorts en arc. Maintenir / relâcher : la charge de l'épée comme de
  l'arc, un anneau montre où elle en est. Garde de la lance : petit bouton tenu. Les boutons portent le nom du prochain coup.
- **Viser** : pas de souris, donc au corps à corps le coup part vers la partie la plus proche, de préférence vers où pousse le joystick (un triangle au sol la montre). À l'arc, on vise au milieu de l'écran :
  glisser depuis le gros bouton tourne la vue sans lâcher la corde.
- **Vue** : glisser à droite. « Suivre » (allumé au départ) garde le monstre devant ; un doigt sur la vue l'interrompt 0,7 s.
- **Menu couché** : quatre pages (Monstres, Équipement, Salon, Réglages) au lieu d'une longue. Cases de 48 à 56 px, « Combattre » toujours visible.
- **Glisser-déposer** : partir de côté, ou poser le doigt 0,22 s, prend la carte ; partir vers le haut ou le bas fait défiler. La carte flotte au-dessus du doigt. « Équiper » / « Essayer » marchent aussi.
- **Paysage** : debout, une consigne et la pause. Android : plein écran et blocage couché en lançant un combat. iPhone : Safari l'interdit aux pages, il faut « Sur l'écran d'accueil » (manifeste et icônes fournis).
- Sous 32 images/s pendant 2,5 s, les pixels grossissent d'un cran.
- Contrôle : `node tools/tactile.mjs`, vrais appuis à plusieurs doigts sur 568×320 et 863×360 (cibles de 40 px au moins, rien de caché ni de chevauché).
- Pas mesuré : un VRAI téléphone (fluidité, chaleur, Safari, encoche, taille ressentie des boutons), et la coop au doigt.

## BOURG, la ville où se retrouvent les joueurs (26/12/2026, EN LIGNE)
Demandé : un comptoir de quête pour lancer les chasses, une forge, un endroit pour stocker plus tard accessoires et consommables (potions,
pièges, munitions, comme Monster Hunter ; on n'y dépose pas armes, armures ni matériaux). Puis, après une première visite : plus grand, pour
s'y balader ; des maisons d'habitation « inutiles », pour la crédibilité ; quelques habitants qui regardent et saluent, rien de plus ; pas de
lignes droites : un village le long d'une rivière, un pont, de quoi faire sur les deux rives.
- Étape 1 (faite) : visite seule, `client/ville.html` (`npm run dev`, puis /ville.html), hors de la construction du site. `npm run ville` en fait une page unique.
- Plan : `shared/src/content/bourg.ts` (mètres ; chaque lieu dans son repère, posé et tourné d'un bloc). Marche, escaliers, ponts, obstacles :
  `shared/src/ville.ts`, pur, prêt pour le serveur. Affichage : `client/src/ville/` (`decor.ts`, `pnj.ts`, `main.ts`).
- Nord : guilde (comptoir, portail, primes) et taverne. Sud : arrivée, forge, armurerie et coffre, échoppe, moulin, belvédère. Trois ponts, un ponton.
- L'idée de départ vient de hd2d-world-builder (MIT), mais ses sols sont des rectangles alignés : format abandonné, rien de son code n'est dans le dépôt.
- Les tests explorent tout le bourg à pied : stations à moins de 14 s de course, aucun terrain isolé, aucun bâtiment sur un autre ni dans l'eau.
- `node tools/ville.mjs <dossier>` : marche au clavier et au doigt, salut d'un habitant, dégagement de la caméra, photos.
- Caméra : vue épaule, comme au combat ; un mur derrière le chasseur la rapproche.
- Pièges : `Tactile` appelle `changed` pendant sa construction, seulement sur un écran tactile ; un maillage par couleur couvre tout le bourg, donc rien n'est
  jamais hors champ (3 images/s sans carte graphique, contre 10 avec un maillage par carré de 32 m).
- Suite : 4. vrais modèles Blender ; à part, décors d'arène.

### Étape 2 : le bourg à plusieurs (EN LIGNE le 26/12/2026, EN ATTENTE d'avis)
- Créer ou rejoindre un salon ouvre le bourg ; seul, le jeu s'ouvre directement au bourg. On s'y sert des lieux avec F, ou le bouton de leur fiche au doigt.
- Départ : F au portail = « prêt ». Tous prêts : 3 s de décompte (tout de suite si on est seul). S'éloigner de 5 m annule.
- Une chasse partie du bourg (toujours, en salon) y revient, devant le portail, sous le bilan. Un onglet caché plus de 2,5 s n'est plus attendu ; une page qui charge l'est 20 s.
- Serveur : `stroll()` et `depart()` de `rooms.ts`, messages `walk` (20 par seconde) et `town`. `PROTOCOL` 16. Le serveur ne vérifie pas les déplacements : on joue entre amis.
- Page : `client/src/ville/bourg.ts` sert au jeu ET à `ville.html` ; `compagnons.ts` dessine les autres joueurs. Le chasseur du bourg est une COPIE : le combat n'est pas touché, il est figé pendant ce temps.
- Les joueurs se traversent au bourg (personne ne peut bloquer une porte). Une cible hors de l'image garde son nom et sa distance au bord.
- `node tools/bourg.mjs` : deux pages, du salon au retour de chasse, puis seul, puis au doigt. `?bourg=non` : les outils de combat entrent en salon par le menu.

### Le bourg sert de menu (26/12/2026, EN ATTENTE d'avis)
- Demandé : plus d'ancien menu après un combat ni par Échap. Échap (bourg, combat, entraînement) n'ouvre plus que : reprendre, retour au bourg, s'entraîner sans dégâts (contre la cible du comptoir), tutoriel, salon, compte, réglages. C'est `data-lieu="pause"` sur `#menu`.
- Monstres : au comptoir. Ce qu'on possède : à l'armurerie seulement. Ce qu'on peut fabriquer : à la forge seulement. Un vrai combat ne part que du portail (« Rejouer » a été retiré du bilan à la demande de l'utilisateur).
- Toutes les visites s'ouvrent au bourg. Le bilan se pose sur le bourg, sans menu derrière. Entraînement ou tutoriel finis, salon perdu : retour au bourg.
- Souris : elle n'est reprise qu'une fois Échap relâché, sinon le navigateur la rendait aussitôt et rouvrait le menu.
- `?bourg=non` garde l'ancien menu complet, pour les seuls outils d'essai (`tools/`).

### Étape 3 : un menu par lieu (EN LIGNE le 26/12/2026, EN ATTENTE d'avis)
- C'est le MÊME menu, réduit à ce qu'on fait dans le lieu : attribut `data-lieu` sur `#menu` (CSS à la fin de `index.html`), `enterPlace()` de `main.ts`, `Satchel.at()` pour l'inventaire. Rien n'est écrit en double.
- Comptoir : monstres, salon, entraînement ; « Accepter la chasse » ramène au bourg, le départ se fait au portail. Forge : ce qui n'est pas encore à soi, ouverte sur ce qu'on peut fabriquer. Coffre : ce qu'on possède, ouvert sur ce qu'on porte.
- À la forge, toucher un matériau manquant ouvre le comptoir sur le monstre qui le laisse. F, Échap ou « Retour au bourg » referment. Un objet fabriqué quitte la grille de la forge pour l'armurerie ; sa fiche reste, pour l'équiper aussitôt. Un essai de la forge vaut pour l'entraînement et s'arrête en entrant à l'armurerie.
- Échoppe : voir « Cuisine et échoppe ».
- `node tools/lieux.mjs` : les trois lieux sur ordinateur et deux téléphones, chevauchements compris.

### Écus et taverne (EN LIGNE le 26/12/2026, EN ATTENTE d'avis)
- Demandé : une monnaie pour fabriquer armes et armures, et pour les repas de la taverne. Prix et primes sont MON choix, à régler à l'usage : `shared/src/content/monnaie.ts`.
- Prime d'une victoire selon le rang du monstre : 120, 180, 260, 360 écus ; défaite : 30 % au plus, selon les dégâts faits. Chacun touche la sienne, en coop aussi.
- Arme selon son niveau : 90, 150, 220, 300 ; pièce d'armure : la moitié ; accessoire : 40 %. S'ajoute aux matériaux. Règle testée : une victoire paie n'importe quel objet de ce monstre ET un repas ; l'or ne force donc jamais à refaire une chasse.
- Repas (`content/repas.ts`) : cinq, 30 écus chacun, un seul à la fois, pour la prochaine vraie chasse, gagnée ou perdue. +5 % d'attaque, 8 % de dégâts en moins, +15 d'endurance, potions +20 %, ou sorts 12 % plus vite. Abandonner une chasse ne le consomme pas.
- Sauvegarde : `gold` et `meal`. Nouveau chasseur : 60 écus. Une sauvegarde d'avant reçoit 60 écus plus la prime de chaque victoire déjà comptée ; ce qui est fabriqué reste acquis. Page restée sur l'ancienne version : le serveur garde ses écus, comme pour les niveaux.
- Page : `client/src/maquette3d/taverne.ts` (bourse et carte, dessins en grilles de pixels).

### Viandes au dépeçage (EN LIGNE le 26/12/2026, EN ATTENTE d'avis)
- Chaque coup de couteau (corps ou queue) donne UNE part de viande EN PLUS du matériau : les 17 % de gemme et le butin ne changent pas. 3 parts par chasse, 4 avec la queue.
- Quatre sortes, `shared/src/content/vivres.ts` : rouge, volaille, reptile, carapace. Pas de poisson : aucun monstre n'en est un (une pêche au ponton, un jour ?). Rien sur Tréant, Golem, Méduse, Spectre, Cyclope, Astre.
- Rangées dans `Save.food`, à part du sac : une page restée sur l'ancienne version ne les efface pas. Visibles dans l'onglet Matériaux (menu et coffre), le bilan, la fiche du monstre.

### Cuisine et échoppe (EN LIGNE le 26/12/2026, EN ATTENTE d'avis)
- Échoppe : 3 légumes à 10 écus, 3 épices à 20. Taverne, onglet « Cuisiner » : une viande + un légume + une épice = un plat, qui prend la place du repas.
- La viande donne l'effet principal (rouge +6 % d'attaque, volaille +18 d'endurance, reptile 10 % de dégâts en moins, carapace potions +24 %), le légume un petit (carotte +8 d'endurance, chou 4 % de dégâts en moins, champignon sorts 8 % plus vite),
  l'épice renforce : piment viande x1,5 ; thym légume x2 ; sel gris viande x1,25 et légume x1,5. Valeurs dans `content/vivres.ts` (MON choix, à régler à l'usage).
- 36 plats, 30 écus d'ingrédients : le prix d'un repas de la carte, donc la règle des primes tient. Testé : un plat bat toujours le repas de la carte du même effet, attaque +10 % au plus.
- Sauvegarde : `grocery` (légumes et épices), à part de `food` (viandes) pour qu'une page d'avant ne les efface pas ; le plat est dans `meal`, « rouge+chou+piment ». Une page d'avant qui enregistre perd seulement le plat déjà cuisiné.

### Panneau des primes : commandes personnelles (demandé et fait le 26/12/2026, EN LIGNE)
- Demandé : des quêtes personnelles, où l'on rapporte des parties d'un monstre pour les revendre au panneau.
- Six commandes par joueur (`shared/src/primes.ts`), monstres ouverts seulement, aussi variés que possible. Quantité : une de plus que ce que le monstre donne d'un coup (2 à 4). Prix : 80 % de la prime d'une victoire pour une partie à casser (100, 140, 210, 290), 50 % pour son trophée (60, 90, 130, 180). Jamais une gemme.
- Rien à accepter : ce qu'on a déjà compte. Règle voulue : une commande livrée ne revient qu'au renouvellement du jour, à minuit, heure du joueur. Ce jour-là les six sont neuves, même celles qui n'étaient pas livrées (MON choix).
- Règle voulue : changer une commande en attente coûte 10 écus, puis 20, 30… Le prix repart à 10 chaque jour (MON choix). Une commande livrée ne se change pas, et ne peut pas revenir par un changement.
- « Chasser » ouvre le comptoir sur ce monstre. La commande est rappelée sur sa fiche, et le bilan dit ce qui est prêt à livrer.
- Sauvegarde : `orders` (jour, liste, livrées, nombre de changements). La page fournit le jour et le hasard, `shared/` reste pur. Deux appareils : le jour le plus récent l'emporte, et ce qui est livré quelque part l'est partout.
- `LATER` (`loot.ts`) : un nouveau champ de sauvegarde s'ajoute à cette liste, le serveur ET la page protègent alors les anciennes versions tout seuls.

#### Idées de l'utilisateur pour plus tard, RIEN n'est fait
- Potager : ABANDONNÉ le 26/12/2026 (utilisateur) : ni parcelle privée, ni rendez-vous quotidien. À la place, plus tard : une zone semi-ouverte où cueillir les plantes sans descendre de cheval, d'un regard et d'un clic (Monster Hunter Wilds).

## BOUCLE DE CHASSE (demandée le 26/12/2026 ; par lots ; lots 1 à 3 EN LIGNE le 26, EN ATTENTE d’avis ; lots 4 et 5 mis en ligne le 26 aussi, EN ATTENTE d’avis)
Décidé avec l'utilisateur : 8 à 10 min par monstre à équipement équivalent, par étapes (5 à 6 min d'abord) ; gemme à 17 % par dépeçage, sûre à la 5e chasse,
nécessaire une seule fois par set, arme comprise ; tutoriel contre la Vouivre ; pas de signaux en coop (ils jouent en vocal). Ensuite, revue des monstres un par un : phases, milieu, armure ; certains seront retirés.

### Lot 1 : niveaux de compte et rangs
- `shared/src/rank.ts` : rang d'un monstre (`rank` de sa fiche) = niveau de ses armes - 1. Rangs ouverts aux niveaux 1, 4, 8, 12 ; un niveau = 100 d'expérience ; victoire 100, ou 130 contre un monstre
  du plus haut rang ouvert ; défaite 40 au plus, selon les dégâts faits. 9 chasses ouvrent tout, sans jamais refaire un monstre (testé). Vaincu une fois (chez un ami) = ouvert. Entraînement libre.
- Sauvegarde : `xp`, `kills`, `best`, `dry`, `taught`. Une sauvegarde d'avant reçoit le rang des monstres dont elle a des matériaux ou des objets. Un onglet resté sur l'ancienne page n'envoie pas ces champs :
  le serveur garde les siens (`accounts.ts`), et la page neuve relit le serveur (`coffre.ts`, version -1).
- Coop : le plus ancien du salon (★) décide des monstres ouverts, tout le monde peut choisir parmi eux. `PROTOCOL` 15.

### Lot 2 : dépeçage, queue, gemmes, récolte
- Règles : `shared/src/content/harvest.ts` (temps et taux) et `loot.ts` (`carve`). Corps, 3 fois : 60 % trophée, 23 % parties, 17 % gemme. Queue tranchée, 1 fois, pendant ou après le combat : 60 % queue, 23 % trophée, 17 % gemme.
  5e victoire sans gemme (`dry`) : le premier coup de couteau dans le corps en donne une. Cela s'AJOUTE au butin sûr ; la fiche du monstre montre les deux.
- 27 gemmes `<id>_gemme`. Une par set, testé : sur le plastron des 4 panoplies, sinon sur l'arme du monstre.
- Le geste : action `carve` de `slayer.ts` (l'arme se range, 2,2 s, un coup reçu ou une roulade l'arrête). F : relever > Rupture si une plaie est ouverte à portée > dépecer > Rupture. Au téléphone, le bouton Rupture devient « Dépecer ».
- Récolte (`recolte.ts`) : 60 s, aucun danger, alliés relevés. Tenir G 1 s ou « Terminer » vote la fin ; vote tout seul 2,6 s après le dernier morceau. En coop le serveur tient le temps et les votes (`rooms.ts`, `gather`) ; un joueur parti ne bloque personne.
  Un joueur arrivé après la coupe n'a pas droit à la queue. Entraînement : rien à dépecer.
- `tools/chasse.mjs` : 27 corps et 9 queues atteints à pied de quatre côtés, puis une chasse à deux.
- **Piège** : `Rig.export` a `step=2` (30 images/s) ; les chasseurs doivent sortir en `step=1` (`Hero.export`), sinon les coups rapides perdent des images.

### Lot 3 : bilan de chasse
- `client/src/maquette3d/bilan.ts`, posé par-dessus le menu après la récolte ou une défaite (pas à l'entraînement) : durée et record, expérience, nouveaux monstres, tableau par joueur, butin séparé (sûr, corps, queue), ce qu'on peut maintenant fabriquer.
- `shared/src/tally.ts` compte. À plusieurs, le serveur compte ce qui touche le monstre et les chutes ; chaque page lui envoie le reste (`own`) ; tout arrive dans le message `end`.
- Fiche d'un équipement : toucher un matériau qui manque choisit le monstre qui le laisse (`sourceOf`).

### Lot 4 : durée et rythme
- **Visé** : 5 à 6 min par monstre avec l'équipement du rang d'avant ; 8 à 10 min quand chaque monstre aura ses phases (revue à part). Hypothèse NON vérifiée : un joueur met 2,5 fois le temps du robot. À corriger avec les durées lues dans le bilan.
- `LENGTH` (`content/bosses.ts`) multiplie les points de vie de TOUS les monstres : une seule valeur à changer si les combats sont trop longs ou trop courts. À 2 depuis l'essai de la grande épée. Le reste est le `hp` de chaque fiche : 3700 (Béhémoth) à 11 900 (Tisseuse).
- **Rage par moments** (`MOOD`, `monstres/base.ts`) : en passant sous 75, 45 et 20 % de ses points de vie il crie, enrage 45 s, puis est à bout de souffle 12 s (pauses de 2,6 s au lieu de 1,2, gestes lents). Un seuil passé en rage attend la fin de la fatigue ; deux seuils passés d'un coup ne font qu'une rage. Les annonces des attaques ne changent pas. Trois traits sur sa barre de vie ; à bout de souffle, il fume et halète.
- Plaies : la zone entamée se remet après 8 s d'oubli au lieu de 5, en 20 s au lieu de 10 ; une cicatrice durcit de 35 % au lieu de 50. Étourdissement inchangé : son seuil suit les points de vie.
- Robot (`duel.mjs`, équipement du rang d'avant), grande épée : 104 à 192 s selon le monstre, 3 à 6 temps forts par minute (rage, fatigue, étourdissement, plaie, partie cassée). Lames 113 à 229 s, lance 79 à 191, arc 67 à 186.
- Robot `joueur` (il ne profite que d'une ouverture sur trois), grande épée, 8 monstres : 3 min 20 à 7 min 30, 1,3 à 3,7 temps forts par minute.
- **Béhémoth retiré des chasses (26/12)** : trop gros, corps en cylindre de 7 m qui empêche de passer sous lui, tête rarement à portée, pas de mouvements naturels, ni rage ni plaie. Il sera le premier
  refait dans la revue des monstres : un peu plus petit, de vraies pattes à frapper, le droit de passer sous son ventre. `retired: true` dans sa fiche ; `HUNTED` (`content/bosses.ts`) = ceux qu'on chasse,
  le serveur le refuse aussi. Le Minotaure donne son cuir (3 par victoire) et, au couteau, sa gemme (`keeps`, 15 %) ; ce que les joueurs ont déjà ne change pas. Son modèle n'est plus chargé au
  démarrage (2,5 Mo de moins, avant compression) ; `dodge`, `duel` et `effets` savent encore l'ouvrir. Le monstre proposé d'abord est le Minotaure, le plus fragile du rang 1 (`FIRST_FOE`).
- `duel.mjs tous|rang2|a,b,c [arme] [secondes] [joueur]` : une ligne par monstre, en moins d'une minute.

### Lot 5 : tutoriel par arme
- `client/src/maquette3d/lecons.ts` : les leçons et leur ordre (`Course`) ; `main.ts` prête la scène (`stage`, `teach`, `askLesson`). Une consigne à la fois, validée quand le geste est RÉUSSI ; textes clavier et doigt. Au moment d'agir, le bandeau devient orange (« Roule ! »).
- 13 leçons pour l'arc et la lance (l'épée et les lames ont en plus celles de leur refonte) : bouger, courir, rouler ; trois propres à l'arme ; traverser un coup, potion, étourdir, plaie, Rupture, trancher la queue, dépecer.
- Contre une Vouivre docile : elle ne bouge que si la leçon parle de ses morsures. Ni dégât, ni butin, ni expérience.
- Proposé à la première visite seulement (compte invité sans expérience, matériau ni objet) ; ensuite, bouton « Tutoriel » du menu (pas en salon). Échap : pause, changer d'arme (ce qui est appris n'est pas à refaire) ou quitter. N, ou « Passer » : leçon suivante ; une leçon passée n'est pas comptée comme apprise.
- Compte : `taught` = `vu` (proposé une fois), `commun` (les bases), `epee`, `lames`, `lance`, `arc`. Déjà là depuis le lot 1 : rien à changer côté serveur.
- Depuis la revue de la Vouivre, sa tête est à hauteur de lame au repos : la leçon « Étourdir » le dit, et la plaie de la leçon « Rupture » s'ouvre sur la tête.
- `node tools/lecons.mjs [arme|page]` : un robot finit les quatre armes, de vrais clics vérifient la première visite, la pause, le changement d'arme et le téléphone. Les outils qui partent d'un compte neuf ferment d'abord la fenêtre (« Plus tard »).
- Première visite, décidé avec l'utilisateur : le tutoriel est proposé, puis, fait ou refusé, on ARRIVE AU BOURG avec l'arme apprise et un mot d'accueil (`arrive()` de `main.ts`). « J'ai déjà un compte » ouvre le menu, au bourg. Lancé depuis le bourg, le tutoriel y ramène. Les visites suivantes s'ouvrent aussi au bourg. `?bourg=non` : pas d'arrivée au bourg (outils d'essai).
- Petit téléphone (720 px au plus) : « Tutoriel » est sur la page Réglages, la barre du haut est pleine.
- `PROTOCOL` 17 (fatigue du monstre, lot 4) ; 16 était celui du bourg.

## LA MONTURE (EN LIGNE le 26/12/2026, EN ATTENTE d'avis)
Demandé le 26/12/2026 : un cheval pour aller plus vite au bourg et au combat, et se sortir d'un mauvais pas. Règles : `shared/src/steed.ts` et `slayer.ts` ; chiffres : `shared/src/content/steed.ts`.
- **Décidé par l'utilisateur** : il arrive de derrière, en fondu, en 1 à 2 s ; la potion passe avant la montée ; on boit en selle ; le cavalier reste vulnérable, le cheval est invincible ; au bourg, on l'appelle sans condition.
- **Choisi ici, à valider** : C (ou le fer à cheval, au doigt) appelle, monte, descend. Arrivée 1,5 s, montée 0,35 s et on monte tout seul. Trot 10 m/s, galop 15 avec Maj (à pied : 6,5 et 9). Aucune attente entre deux appels.
  Attaquer, garder, rouler ou lancer un sort (sauf Écailles) fait descendre aussitôt. Un coup reçu jette à bas et le cheval s'en va. Si l'on agit pendant qu'il arrive, il attend 8 s à côté : C pour monter. On ne relève pas un ami du haut de sa selle.
- **Affichage** : `cheval.ts` (allures, fondu par pixels) ; `chasseur.ts` l'assoit en tournant ses os (`SEATED`), rien n'est dans le modèle du chasseur. Modèle : `tools/blender/cheval.py` ; robe et crinière sont des matériaux à part, pour de futures robes au choix.
- **Bourg** : là où la place manque derrière le joueur, il surgit de plus près. Un mur l'arrête.
- `PROTOCOL` 19 : la pose et la marche portent le cheval. Rien de nouveau dans la sauvegarde.
- `node tools/cheval.mjs [captures] [combat|bourg|doigt|deux]` : tout cela dans le vrai jeu.

## REVUE DES MONSTRES, UN PAR UN
Demandé le 26/12/2026 : des monstres couchés sur l'horizontale (on peut frapper partout), plus rapides, qui enchaînent ; une annonce d'environ 1 s convient, mais la frappe doit être foudroyante.
La Vouivre est le MODÈLE des autres : posture, temps et suites sont à reprendre pour les suivants (ordre décidé le 27/12 : par rang ; Minotaure, Cocatrix, Crapaud, Tigre et Basilic faits, puis le reste du rang 2 ; Béhémoth à la fin).

### La Vouivre (EN LIGNE le 26/12/2026, EN ATTENTE d'avis)
- **Ce qu'on reprend de Monster Hunter** (les idées, pas les chiffres : aucune page lue ne donne de durées) : corps horizontal, tête accessible mais dangereuse ; annonce claire puis coup très court ; charges répétées avec une
  nouvelle visée ; balayage de queue qui revient dans l'autre sens ; recul qui cache la suite ; coup de queue retourné, annoncé par un pas en arrière ; l'ouverture vient À LA FIN d'une suite.
- **Posture** : `STAND`, `CROUCH` et `FLAT` de `tools/blender/vouivre.py`. Tête, queue et ailes à portée d'épée au repos (avant : la tête était à 6,3 m, la lame monte à 3,4). Elle se DRESSE pour prévenir. Repoussée, elle garde
  la tête haute : sinon la lance, qui pare de face, gagnait en 92 s.
- **Frappes** : queue 0,36 s (avant 0,8), piqué 0,5 s (0,65), jet balayé 1 s (1,4), ruée de 20 à 38 m/s (17 à 30), morsures à 750, 1250 et 2200 ms. Pause entre deux coups 750 ms (1200), à-coups 400 ms (520), course 9,5 m/s (6,5).
- **Nouvelles attaques** : `snap` (coup de croc, le coup courant), `pounce` (bond sur la cible), `lash` (retour de queue, en suite seulement), `hop` (recul sans dégât), `flip` (Volte de queue : après la 1re rage, plus jamais une fois la queue tranchée).
- **Suites** : `combos` de la fiche. `max` : trois coups au calme, quatre en rage. `after` : pour chaque coup, ceux qui peuvent suivre, avec chances, distance et angle. `flow` : l'instant où le geste est coupé pour enchaîner.
  Cible hors de portée à cet instant : elle finit son geste et laisse toute son ouverture. Un monstre sans `combos` garde l'ancienne règle (`rage.chains`). La page fond chaque pose dans la suivante en 180 ms.
- **Mesuré** (simulation, 48 min de combat) : 17 coups par minute au lieu de 10. Esquive : 96 cas sur 96, marge de 100 ms au moins, avec les quatre armes. Points de vie inchangés (7400) ; les coups fréquents font un peu moins mal.
  Robot, équipement du rang d'avant : épée 142 à 168 s, lames 139 à 163, lance 136 à 146, arc 163 à 192 (arc avant : 153 à 184, avec le même robot).
- `duel.mjs` : le robot sait maintenant quand la queue arrive à SA place (un balayage n'arrive pas partout au même moment).
- `PROTOCOL` 18 : les messages n'ont pas changé, mais une page restée ouverte ne connaîtrait pas les nouvelles attaques.
- **Défaut ancien, non corrigé** : une flèche visée sur le bord d'une aile rate souvent, avant comme après cette revue (membrane fine et mobile).
- **Reste** pour 8 à 10 min : phases plus marquées, sa zone, son décor. À décider après essai.

### Le Minotaure (mis en ligne le 27/12/2026, en attente d’avis)
Un bourreau qui traque : 14 gestes au lieu de 5. Réglages : `content/monstres/minotaure.ts`.
- **Posture** : voûté, un poing au sol, la hache qui racle ; la tête est à portée d'épée au repos. Il se dresse pour prévenir. `STOOP`, `UP`, `STUCK` dans `minotaure.py`. La hache et le poing gauche s'y donnent par rapport au SOL (`axe`, `fist`, `hold`), et `tween` passe d'une pose à l'autre : à reprendre pour les autres monstres armés.
- **Attaques** : manche (coup courant), fauche, revers (en suite), hache, **hache retenue** (même départ, 0,7 s plus tard), coup de cornes, ruade, grand tour, charge, bond, gerbe de pierres, recul ; **tourbillon** après la 1re rage.
- **Suites** : 2 coups au calme, 4 en rage. En rage, jusqu'à 3 charges de suite tant qu'il a ses cornes. Cornes brisées : plus de coup de cornes. Hache fendue : ni tourbillon, ni gerbe.
- **Règles nouvelles, pour tous** : `crash` (une ruée qui finit de face dans le mur mène à cette attaque sans danger : ici 3,4 s les cornes coincées) et `greed` (il voit boire à plus de 11 m et charge, 65 % de chances, un tirage par potion ; `Prey.drinks`). `again` accepte `angry` et `part`. `NEVER` : attaque réservée aux suites. `PROTOCOL` 27.
- **Mesuré** : 15,7 coups par minute au calme, 18,4 en rage (Vouivre 17,5 et 22 ; Cocatrix, pas encore revu, 11,5 et 14,5). Esquive : au moins 130 ms de marge partout, avec les quatre armes. Robot, équipement du rang d'avant, 16 combats, tous gagnés : 3 min 52 en moyenne
  (avant 4 min 08), car sa tête se frappe bien plus souvent. Points de vie 8000 (7800).
- `duel.mjs` : le robot à la grande épée ou aux lames quitte une ruée de côté (il roulait dessous). `dodge.mjs` : une toupie qui avance se mesure coup par coup, et ses coups à la file.

### Le Cocatrix (mis en ligne le 28/12/2026, en attente d’avis)
Idée : un coq de combat. Au repos le cou est bas, tendu vers toi, la tête à hauteur d'épée ; il se dresse pour annoncer. Il pique, feinte, saute sur ton flanc.
- 12 attaques (5 avant) : coup de bec, bec retenu (même départ, frappe 0,7 s plus tard), picorage en trois coups qui avance, coup d'ergot, gifle d'ailes (flancs),
  volte-fouet, pas de côté (sans dégâts), battement (devenu rare ; suivi des éperons), course folle, éperons sautés, souffle, danse des ergots (après la première rage).
- **Nappes de poison** : le souffle en laisse trois, 5 s. 3 PV toutes les 0,5 s à qui reste dedans, sans recul ni chute, jamais jusqu'à la mort ; une roulade les traverse sans mal.
- **Bec planté** : si le DERNIER coup du picorage ne touche personne, 2,5 s le bec dans le sol, tête offerte.
- Suites : 2 coups au plus au calme, 4 en rage ; le pas de côté n'est pas compté. Crête brisée : plus de souffle, donc plus de nappes. Queue tranchée : volte-fouet de très près seulement.
- Mesures : 17,4 coups/min au calme et 20,5 en rage (avant 11,5 et 14,5) ; dégâts 12 à 28 ; 95 cas d'esquive sur 95 aux quatre armes ;
  robot `rang` : 4 min 03 en moyenne (3 min 18 à 4 min 26), 16 victoires sur 16. Points de vie 7000 (8100), car il se déplace plus.
- `FIRST_FOE` est maintenant écrit en dur (Minotaure) : les points de vie ne décident plus du premier monstre proposé.
- `PROTOCOL` 28 (nappes). La règle « plus de la moitié des attaques met à terre » ne compte plus que les attaques qui blessent.
- Outils corrigés : le robot attend la queue d'une volte au bon moment et quitte les ruées de côté à l'arc aussi ; `dodge.mjs` rend ses points de vie au monstre à chaque essai.

### Le Crapaud (mis en ligne le 28/12/2026, en attente d’avis)
Idée : un glouton à l'affût. Tassé, presque immobile, il te suit des yeux puis explose d'un coup ; il t'attire à lui.
- 12 attaques (5 avant) : coup de tête, gifle palmée (deux pattes), goulée, goulée retenue (même départ, 0,7 s plus tard), ruade, coup de langue, langue balayée,
  saut de côté (sans dégâts), ventre gonflé, plat ventre, crachats (trois boules, puis en cloche), trois bonds (après la première rage).
- **La langue attrape** (`grabs`) : touché, on est ramené à 6,6 m de son centre sans tomber, et il enchaîne une goulée (`Link.caught`). Une garde empêche la prise ; une roulade évite la goulée qui suit.
- **Le ventre se crève** (`swell`) : 2 s pour lui prendre 0,8 % de ses points de vie de départ (la moitié pustules crevées) ; il reste alors à plat 3,2 s, sans nuage. En coop, les dégâts de tous s'ajoutent.
- **Nappes** : le nuage en laisse cinq, partout sauf devant sa gueule ; chaque crachat en cloche (`spill`) en laisse une où il tombe.
- Suites : 2 coups au plus au calme, 4 en rage. Couronne arrachée : plus de goulée retenue. Pustules crevées : plus aucune nappe (`dry`).
- Mesures : 16,1 coups/min au calme et 20,6 en rage (avant 12,9 et 16,1, même simulation) ; dégâts 14 à 34 ; 97 cas d'esquive sur 97 aux quatre armes, 117 ms de marge au moins ;
  robot `rang` : 4 min 07 en moyenne (3 min 05 à lance, jusqu'à 5 min 02 à l'épée), 16 victoires sur 16. Points de vie 10 700 (11 600).
- Le robot ne cherche pas à crever le ventre : il y arrive de 0 à 6 fois par combat. La ruade est rare, il se retourne le plus souvent.
- `PROTOCOL` 29.

### Le Tigre-foudre (mis en ligne le 28/12/2026, en attente d’avis)
Idée : le chasseur, c'est lui. Il rampe, la tête plus basse que les épaules, rôde, puis tout part d'un coup.
- 12 attaques (5 avant) : coup de patte, double griffe, sabres, sabres retenus (même départ, 0,7 s plus tard), pas de côté, fouet de queue (il se retourne en fauchant), saut arrière et rôdeur (sans dégâts),
  ruée éclair (22 à 70 m/s), bond foudroyant, crinière d'orage (rare), chasse à l'orage (trois ruées croisées, après la première rage).
- **L'éclair en retard** (`bolts`) : sabres, pas de côté, bond et ruées marquent le sol ; 1 s après, la foudre y tombe (14 dégâts, on bronche sans tomber). On en sort en marchant, arme lourde sortie.
- **Le rôdeur** (`prowl` + `swell`) : 1,5 s à tourner autour de sa cible, entre 8 et 13 m, d'un côté puis de l'autre. Lui prendre 0,8 % de ses points de vie de départ le fait trébucher (2,7 s ouvert). En coop, les dégâts de tous s'ajoutent.
- Suites : 2 coups au plus au calme, 4 en rage. Sabres brisés : plus de sabres retenus. Queue tranchée : plus d'éclair en retard, fouet seulement de très près.
- Mesures : 17,6 et 22,9 coups/min au calme et en rage (avant 15,4 et 18,3, même simulation) ; dégâts 14 à 32 ; tous les cas d'esquive réussis aux quatre armes, éclairs compris, 117 ms de marge au moins ;
  robot `rang` : 3 min 42 en moyenne (avant 3 min 54), 16 victoires sur 16 ; lance 2 min 23, lames 3 min 35, arc 3 min 50, épée 5 min 02 (avant 3 min 35 à l'épée : c'est l'arme qui souffre le plus de sa vitesse). Points de vie 7 200 (9 100).
- À l'épée, le robot ne fait presque jamais trébucher le rôdeur : il faut courir vers lui dès qu'il part. L'arc y arrive 3 fois par combat.
- `PROTOCOL` 31.

### Le Basilic (codé le 28/12/2026, sur la branche, mise en ligne à valider)
Idée : le gardien de pierre. Long, lourd, patient ; il change le terrain, et ce terrain sert aussi au chasseur.
- 12 attaques (5 avant) : coup de croc, happée, double happée, happée retenue (même départ, 0,7 s plus tard), piétinement (flancs), balayage de queue (il se retourne en fauchant), tonneau (rare), volte (sans dégâts),
  crachat pétrifiant, ruée ondulante, regard de pierre, avalanche (après la première rage).
- **Les blocs** (`blocks`, `BLOCK` dans `shots.ts`) : chaque crachat en plante deux, 5 m derrière sa cible ; quatre au plus, le plus vieux s'effrite. Ils arrêtent ses tirs et son regard, et bloquent les chasseurs (pas leurs flèches).
  Il écrase ceux sur lesquels il marche ; s'il en heurte un en pleine ruée (`smash`), le bloc éclate et il est sonné 3 s. Entre la caméra et le chasseur, un bloc devient transparent.
- **Le regard** (`gaze`, 1,6 s) : qui le regarde à cet instant, à moins de 25 m et sans bloc entre eux, marche deux fois moins vite pendant 3 s (`STONE`, `slayer.ts`) ; chaque roulade en retire 1 s. Aucun dégât. Chaque page juge pour son chasseur.
- Couronne brisée : le regard ne porte plus qu'à 10 m, plus de happée retenue. Épines brisées : tonneau à 60 % de ses dégâts (`softer`), avalanche d'une seule vague (`whole`).
- Suites : 2 coups au plus au calme, 4 en rage.
- **Crachat corrigé pour l'arc** : il part droit devant sa gueule (`straight`), sa visée s'arrête 320 à 350 ms avant, l'éventail est plus ouvert (0,3 rad). Avant, le robot à l'arc perdait 4 combats sur 4 ; maintenant il en gagne 4 sur 4.
- Mesures : 16,3 et 22,1 coups/min au calme et en rage (avant 13,5 et 16,9) ; dégâts 16 à 32 ; tous les cas d'esquive réussis aux quatre armes, 100 ms de marge au moins (le regard n'y est pas : ses règles ont leurs tests) ;
  robot `rang` : 4 min 10 en moyenne, 16 victoires sur 16 (épée 3 min 48, lames 3 min 44, lance 4 min 21, arc 4 min 47). Points de vie 8 200 (10 500).
- Le robot sait tourner le dos au regard, pas se servir des blocs. Piétinement, balayage et volte sortent surtout contre qui passe sur ses flancs ou dans son dos.
- `PROTOCOL` 32.

## CARNET DE CHASSE (EN LIGNE le 26/12/2026, EN ATTENTE d'avis)
Demandé : dans le jeu, tout ce que fait chaque monstre, illustré, ouvert une fois qu'on l'a vaincu ; et de quoi voir lesquels demandent le plus de travail.
- Dans la fiche d'un monstre, bouton « Carnet : ses attaques » dès la première victoire du compte (`kills`). Chaque attaque : un film en boucle à la vraie vitesse (ou au ralenti), une frise (annonce, coups, ouverture), le conseil, les chiffres, les suites.
- **Vue de revue** : ajouter `?carnet=tout` à l'adresse. Tous les carnets sont ouverts, et un tableau compare les 27 monstres au modèle (la Vouivre revue). Elle ne donne rien d'autre : ni victoire, ni objet.
- Les chiffres viennent des fiches (`shared/src/notes.ts`) : rien à recopier. Les films sont tournés dans le vrai jeu par `node tools/carnet.mjs [monstre]` (3 min pour tous, 15 Mo, un seul monstre téléchargé à la fois).
  Un test échoue si les temps d'une attaque changent sans refaire son film ; il ne voit PAS un changement du seul modèle ou des seuls effets.
- Contrôle : `node tools/feuilleter.mjs`.
- Ce que montre la revue : à part la Vouivre et le Minotaure, aucun monstre n'a de vraies suites, d'attaque réservée à la rage, ni plus de 6 attaques ; 17 sur 27 ont au moins une partie hors d'épée au repos.

## ARMES : recherche et proposition dans [ARMES.md](ARMES.md) (26/12/2026) ; la grande épée d'abord
### Grande épée, refonte (26/12/2026, EN LIGNE, EN ATTENTE d'avis)
Demandé : « la plupart des dégâts se font dans les attaques chargées », préparées avant l'ouverture ; coups secs bien plus faibles ; coups plus lourds, plus lents, dont on sent l'impact ; duel de force ; F à double usage.
- **Dégâts** (`content/greatsword.ts`), par seconde, avant puis après :
  | Coup | sans charger | à pleine charge |
  |---|---|---|
  | Entaille | 41, puis 15 | 61, puis 71 |
  | Entaille puissante | 57, puis 21 | 83, puis 97 |
  | Vraie entaille | 55, puis 25 | 122, puis 153 |
  | Balayage, remontée | 32 et 39, puis 12 et 15 | - |

  Charge : x 2,6 / 5,6 / 10 (avant 1,7 / 2,7 / 4), mêmes 350 / 750 / 1200 ms. Part des coups secs dans un combat du robot contre la Vouivre : 8 à 15 % avant, 2 à 6 % maintenant.
- **Poids** : préparation 420 -> 540 ms, la lame prend son élan 80 ms avant de toucher (`hits.from`), il ne peut enchaîner que 360 ms après au lieu de 200, et l'épée reste plantée au sol avant qu'il l'arrache.
  `heavy` dans la fiche : frappe qui accélère, arrêt sur image jusqu'à 300 ms (avant 195), monstre bousculé d'un rien (`bump`), poussière et choc sourd au sol (`thud`).
- **Duel de force** (`clash`) : une charge de niveau 1 au moins, lâchée dans l'attaque (elle doit arriver dans les 260 ms), de face, bloque les deux : c'est un bras de fer, voir « Duel de force : bras de fer » plus bas.
  Le monstre chancelle ; à pleine charge il est RENVERSÉ 3 s. Aucune limite de fréquence, comme pour la garde parfaite. Ni tir, ni souffle, ni piqué (`repels`).
- **Charge d'épaule** : le coup suivant garde la moitié de la charge. **Balayage** puis clic gauche : directement l'entaille puissante.
- **Jauge et Brise-montagne** (`ultimate`) : barre orange sous l'endurance ; une charge donne 5 / 11 / 20 %, un preshot 8 % de plus, un duel 25 %. Pleine : F, deux frappes, 528 dégâts, il encaisse sans broncher.
  Avec une plaie ouverte à portée, F reste la Rupture. Sans plaie, la Rupture ne vaut plus que 45 % (elle dépassait tous les coups secs).
- **Durée des combats** (robot, 24 monstres comparables) : 138 s avant, 128 s après, donc les points de vie n'ont pas bougé. Les 27 sont battus.
  Vouivre : 91 à 153 s ; en cherchant les duels, 124 à 174 s, et un combat perdu sur quatre : un duel raté se paie. Chiffres très variables, 4 combats chacun.
- `PROTOCOL` 20 (19 : la monture). Plafond de dégâts d'un coup au serveur : 3000. Bilan : « Gardes parfaites et duels ».
- Tutoriel : deux leçons de plus (`epee-duel`, `epee-ultime`). Robot : `node tools/duel.mjs vouivre epee 400 - - rang duels`.

### Duel de force : bras de fer
Demandé après essai : le premier duel n'était « qu'un énorme coup ». Maintenant : la caméra se met de côté, tout près, lame contre gueule, et on clique vite.
- Règles (`content/duel.ts`, `slayer.ts`) : le duel part à 40 % (50 à 60 % avec une grosse charge). Chaque clic gauche pousse, le monstre repousse. Il faut environ 4,5 clics par seconde pour tenir : 3 perdent, 6 gagnent. Sans cliquer, perdu en 1,5 s. 4,5 s au plus.
- Gagné : monstre renversé 3 s, coup porté, suite déjà chargée, jauge +25 %. Perdu : projeté à 6 m et dégâts de l'attaque. Chaque duel perdu par le monstre le rend 12 % plus fort au suivant (36 % au plus) : on ne le renverse pas en boucle.
- Le monstre ne fait rien d'autre pendant ce temps ; rien ne peut toucher celui qui tient, les alliés frappent librement.
- Pose : chaque monstre la trouve seul dans ses attaques (`Actor.findStance`) : l'instant où sa gueule (à défaut un membre) arrive à hauteur de lame ; trop grand, il se penche. La caméra reste de côté tant que rien ne cache le chasseur. Calculée au début du combat. Vu en image sur les 27.
- Coop : le serveur tient le duel (messages `duel` et `settle`, `World.duel`), `PROTOCOL` 21. Si le coup lancé étourdit le monstre avant, il n'y a pas de duel : le chasseur enchaîne aussitôt.
- Points de vie doublés pour tous (`LENGTH` = 2) : robot, 27 monstres gagnés, 4 min 25 en moyenne (2 min 10 avant), 2 à 4 temps forts par minute. Matériaux par combat inchangés, donc deux fois moins par minute.
- **Trouvé en chemin, corrigé** : collé de face à la Mante, à la Tisseuse ou au Ver des sables, on n'était JAMAIS attaqué (aucune attaque à cette distance). Au bout de 1,8 s ils se dégagent (`CRAMPED_MS` dans `boss.ts`), et un test
  le vérifie pour les 27. Coup de queue du Ver : zone active de 220 à 160 ms, pour rester évitable de près (marge minimale 33 -> 100 ms).

### Lames jumelles, refonte (en ligne le 26/12/2026 ; « ok pour l'instant »)
Approuvé par l'utilisateur : pression continue, l'inverse de la grande épée. Élan RETIRÉ (« un peu trop fort »), furie lancée à la main avec F, l'endurance fond pendant la furie.
- **Fureur** (`meter`) : + 3,5 % par coup porté, + 25 % par attaque traversée ; tient 4 s sans frapper puis retombe de 3 % par seconde ; pleine, elle attend. Réglages : `fury` dans `content/twinblades.ts`.
- **Roulade tranchante** (`slice`) : rouler À TRAVERS une attaque coupe ce qui est à moins de 2,8 m, une fois par roulade. Une roulade dans le vide ne coupe rien.
- **Furie** : F, fureur pleine et 30 d'endurance. 12 s au plus, 5 d'endurance par seconde, rien ne revient. Autres coups (Crocs, Tourbillon, Ruée tranchante), 6,8 m/s, roulade plus courte et plus longue portée.
  Traverser une attaque la prolonge et rend l'endurance de la roulade. Elle s'arrête à sec, à terre, ou par F.
- **Tempête de lames** : F pendant la furie. Sept coups et une chute, puis 0,8 s sans défense. Deux appuis de suite sur F ne la gâchent pas. Près d'une plaie ouverte, F reste la Rupture.
- Coups hors furie baissés de 15 %. Robot, 27 monstres, équipement du rang d'avant : 4 min 18 en moyenne (grande épée 4 min 24 ; anciennes lames 4 min 52). Sans jamais lancer la furie : environ 40 % plus long.
- Coop : la pose porte `fury` à la place de l'Élan, `PROTOCOL` 22 ; les alliés voient les lames rouges.
- **Règle ajoutée, testée pour toutes les armes** : `dodge.chain` >= `iframeTo`. Avec 230 ms, un clic trop tôt après une roulade de furie lui ôtait sa protection.
- Le robot perd des vies contre le Béhémoth : il use ses roulades sur les deux premiers poings du Piétinement, qui ne l'atteignent pas. L'attaque reste évitable (`dodge.mjs`).
- Règle des 250 ms avec la roulade de furie : 27 monstres mesurés, rien de moins bon qu'avec la roulade normale. **Défaut ancien, à corriger** : à 12 m du Cerbère, une seule roulade
  ne suffit pas contre son Souffle (1,4 s de feu) avec les lames ni avec l'arc (`node tools/dodge.mjs cerbere lames souffle`). La grande épée passe, la lance garde.

### Lance, refonte (en ligne le 27/12/2026 ; « ok pour l'instant »)
Idée : un mur qui riposte. Chaque coup arrêté se rend ; les dégâts sont dans les ripostes, plus dans les estocs. Réglages : `content/lance.ts` ; règles : `slayer.ts` (`reply`, `riposte`, `fillMeter`).
- **Revers** : un coup simplement bloqué ouvre 0,7 s pour le rendre (clic gauche, 52 dégâts, à l'abri derrière l'écu). La garde tenue n'est donc plus passive.
- **Triple riposte** : garde parfaite, puis trois clics gauches : 60, 60, puis l'Empalement (130). Protégée de face pendant la préparation et la frappe de chaque coup.
- **La garde coupe un estoc** qui n'est pas encore parti, et peut être parfaite : on frappe sans cesse et on lève l'écu au dernier moment. Un clic resté en attente n'en fait plus sortir.
- **Jauge** : + 8 % par coup bloqué, + 20 % par garde parfaite ; rien d'autre ne la remplit. Pleine, F : **Perce-rempart** (loin d'une plaie, où F reste la Rupture). 12 m À TRAVERS le monstre
  (`pierces`), cinq coups, 360 dégâts sur la fiche ; l'écu protège de face, l'armure ailleurs ; puis 1,2 s pour se remettre.
- Estocs baissés de 25 % : 17, 17, 40. Robot, 26 monstres, équipement du rang d'avant : 4 min 25 en moyenne (avant 4 min 23 ; épée 4 min 24). Contre la Vouivre, avant le dernier réglage : 43 à 48 % des dégâts
  viennent des ripostes, 11 à 14 % du Perce-rempart. Le robot réussit presque toutes ses gardes parfaites : un joueur fera moins.
- Défaut ancien : le Scorpion reste long à la lance (7 min 40 ; il était déjà le plus long avant).
- Cinq animations de plus dans `lance.py`, deux leçons de plus (Revers, Perce-rempart). `PROTOCOL` 23.

### Arc, refonte (en ligne le 27/12/2026 ; carquois et enduits le même jour ; retouches demandées après essai, mises en ligne le même jour, en attente d’avis)
Idée : rester mobile et garder sa distance. Réglages : `content/bow.ts` ; règles : `slayer.ts` (`steady`, `feedSweet`) et `arrows.ts` (`Beacon`, `plant`, `seek`, `burn`, `plough`).
- **Roulade** : elle coupe le tir qu'on bande, et rien n'en reste (la « corde tendue » de la première version, qui gardait la charge, a été retirée à la demande de l'utilisateur, avec le tir déjà à moitié bandé après une roulade).
  Rouler À TRAVERS une attaque rend 25 d'endurance, 8 % de jauge et 25 % de la barre de traçante (`steady`).
- **Traçante** (clic droit PENDANT qu'on bande ; bouton « Traçante » au téléphone) : une flèche plantée 10 s suit la partie touchée (le corps si cette partie tombe). Les flèches de son archer partent en gerbe et
  courbent leur course jusqu'à elle ; chacune lui ajoute le quart de ses dégâts ; elle éclate au bout du temps, ou dès qu'elle est pleine. Une seule à la fois ; celles des alliés ne la rejoignent pas.
  Elle a sa propre barre, bleue : 20 s, moins 3 % par tir à bonne distance et 25 % par roulade parfaite. Elle ne vient pas du carquois.
- **Carquois** (`slayer.ts` : `quiver`, `dry`, `earn`) : 10 tirs, puis recharger (0,9 s en marchant ; une roulade ou un coup reçu l'interrompt). **R** court : le même enduit. **R tenu** : la roue, un geste de souris ou de pouce choisit,
  lâcher recharge. Carquois vide, cliquer recharge aussi. À l'arc, l'Envol des bottes passe donc de R à **T**.
- **Enduits** (`content/coats.ts`) : simples (gratuites), perforant (3 touches, ×0,55 sur un corps mince), contact (0 à 8 m), poison, paralysie. Celui de puissance a été retiré. Un carquois enduit coûte une dose sur 3.
  Une dose revient pour 2000 dégâts de flèches SIMPLES (`worth`, hors force de l'équipement), ou en une minute de repos, comptée 4 s après la dernière blessure (`calmMs`). Flèches enduites, traçante, baliste et Rupture n'en rendent pas.
  Robot : 6 carquois enduits pour 10 simples en 4 min. Les touches en plus du perforant ne remplissent pas les barres. À l'entraînement, doses et traçante vont au vrai rythme.
- **Jauge** : les tirs à bonne distance (9 à 19 m) la remplissent, de 1 à 7,5 % selon la charge. Pleine, F : la **baliste** (près d'une plaie, F reste la Rupture). 1,9 s à armer, une roulade l'interrompt sans perdre la jauge.
  Le trait file à 130 m/s, tombe à 10 m/s dans la chair et blesse tous les 0,7 m (`plough`) : plus il traverse de monstre, plus il fait mal.
- Robot, 26 monstres, équipement du rang d'avant, enduit perforant, PV divisés par les dégâts par seconde (défaites comprises) : 262 s, comme l'épée et la lance (264 s) ; tirs relevés de 5 % pour compenser les enduits plus rares.
  `duel.mjs … enduit=<nom>` compare les enduits et compte les carquois. Baliste : 3 à 8 % des dégâts.
- **Le robot perd à l'arc** contre 7 monstres sur 26 au moins une fois : il ne sait pas éviter les longs souffles de loin. `dodge.mjs` : ces attaques sont évitables, sauf le Souffle du Cerbère à 12 m (défaut déjà noté plus haut).
- Défaut ancien corrigé : la traînée des flèches était dessinée devant elles.
- Coop : `PROTOCOL` 26 (la pose porte l'enduit, un coup porte sa dose ; le serveur n'accepte une dose que d'un arc, et la borne). Trois leçons propres : traçante, enduit, baliste. Animations `tracer`, `ballista`, `reload` dans `arc.py`.
- `tactile.mjs` coupe l'ambiance et les décors, comme `coop.mjs` : sans carte graphique, un appui n'aboutissait pas toujours, sur `main` aussi.

### Mouvements du chasseur (coups : en ligne le 28/12/2026, « beaucoup mieux »)
Demande : des gestes « abusés », où tout le corps sert au coup. Règle retenue : trois poses reconnaissables à l'arrêt, **anticipation, exécution, récupération**. Aucune règle ne change (temps, dégâts, portées) : seuls les clips changent.
- **Grande épée, charge** : palier 1, lame derrière la tête ; palier 2, il l'abaisse derrière lui et se ramasse ; palier 3, roulé en boule, pointe au ras du sol. Entaille : elle décrit tout le cercle. Entaille puissante chargée et balayage :
  l'élan lui fait faire un tour. Vraie entaille chargée : un tour en l'air. Brise-montagne : saut périlleux avec la lame.
- **Arc** : tir puissant, perforant et baliste partent d'un tour à 360° ; la salve finit en salto arrière ; bander l'enfonce jusqu'au genou. En marchant, seul le haut du corps joue le geste.
- **Lames** : genou levé puis grande fente à chaque entaille, bond en vrille. **Lance** : tout le corps passe dans la pointe, l'Empalement part d'un tour et soulève.
- **Technique** : `<coup>_charge` (joué bouton tenu), `<coup>_full` (frappe des paliers 2 et 3), `_walk` (sans les jambes), choisis par `gesture()` dans `chasseur.ts`. `flowing()` (`hero.py`) garde l'élan d'une pose à l'autre : avant, le geste s'arrêtait à chaque clé.
- **Contrôles** : `node tools/gestes.mjs <arme> sortie.png [coups]` (planche des poses) ; `node tools/allonge.mjs` mesure aussi les coups chargés : pointe et portée d'accord à 15 cm près, sauf la Furie des lames (31 cm trop courte, 38 avant).
- **Corps** (28/12/2026, sur la branche) : course à grandes foulées avec un temps en l'air, buste et hanches opposés ; épée sur l'épaule en courant ; il penche dans ses virages, plonge au départ et se cabre à l'arrêt (`sway`, `chasseur.ts`).
  Roulade : il plonge bras devant, se met en boule, se relève accroupi. Coup reçu : cambré, un pied décollé, puis plié en deux. Mort : cambré, à genoux, puis face contre terre (1,6 s). Lance : clips `block_hit` (il glisse, écu dans l'épaule) et `parry` (il chasse le coup).
  Planche : `node tools/gestes.mjs <arme> sortie.png corps`.

### Pièges et capture (28/12/2026, sur la branche, en attente d'avis)
Demande de JL : pas de bombes de dégâts ; un piège qui immobilise, un piège qui électrocute, une capture à la fumigène. Cueillette à cheval : plus tard, si on la fait.
- **Sacoche**, refaite à chaque chasse : 1 fosse (touche 3), 1 piège électrique (4), 3 fumigènes (5) ; au téléphone, trois cases sous les potions. L'arme se range d'abord. Interrompu avant la pose, on garde l'objet.
- **Fosse** : 2,1 s à poser, tient 7 s, il s'enfonce (sa tête et son dos descendent). **Électrique** : 1,05 s à poser, tient 4,5 s, remplit 30 % de la jauge d'étourdissement. Le même piège le reprend 30 % moins longtemps, jusqu'à 40 % du temps.
- En l'air, en plein bond, à terre ou en duel, il ne le déclenche pas ; en ruée, si. Tenu, il ne s'écroule pas : l'étourdissement attend la sortie. Aucune immunité par monstre pour l'instant.
- **Capture** : sous 25 % de ses points de vie (trait vert sur sa barre), tenu par un piège, et enfumé. La fumée dure 12 s sur lui : l'ordre est libre. Récompense : le trophée et 4 tirages au dépeçage d'un coup (3 au couteau), la gemme due comprise.
- **Fichiers** : valeurs `content/traps.ts`, règles `gear.ts` (état dans `Boss` : `traps`, `smokes`, `drugged`, `caught`), gestes `slayer.ts` (`trap`, `throw`), image `pieges.ts`. `Ailing.held` porte aussi `fosse` et `foudre`.
- **Coop** : `PROTOCOL` 30 (messages `trap` et `smoke`, pièges dans `world`, `caught` dans `end`). Contrôles : `node tools/pieges.mjs`, `node tools/coop.mjs 100 - piege`, `shared/test/gear.test.ts`.
