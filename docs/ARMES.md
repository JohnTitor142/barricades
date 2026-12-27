# Refonte des armes : recherche et proposition (26/12/2026)
Demandé : « le gameplay est assez banal et mou ». Source principale : Monster Hunter WILDS (l'utilisateur y a beaucoup joué ; il ne connaît ni World ni Rise). Accepté : la touche F à double usage, et commencer par la grande épée (FAITE, en ligne, en attente d'avis : voir `BOSS.md`, « Grande épée, refonte »). Les autres suivent l'ordre du tableau, une par une.

## Pourquoi c'est mou aujourd'hui (lu dans nos fiches)
| Arme | Coups (hors Rupture) | Ce qui répond à l'attaque du monstre | Ressource à remplir |
|---|---|---|---|
| Grande épée | 7 | charge d'épaule : elle encaisse, sans rien gagner de plus | aucune |
| Lames jumelles (REFAITES depuis : voir `BOSS.md`) | 5 | Élan (+35 % pendant 5 s) après une roulade à travers un coup | aucune |
| Lance (REFAITE depuis : voir `BOSS.md`) | 6 | garde parfaite, puis riposte à 130 dégâts : la seule vraie récompense | aucune |
| Arc (REFAIT depuis : voir `BOSS.md`) | 4 | aucune | aucune (endurance seulement) |

1. **Rien à construire** : aucune jauge, donc aucun but entre deux ouvertures et aucun « grand coup » attendu.
2. **Tous les coups se valent** : à l'épée sans charge, l'enchaînement donne 37 à 67 dégâts par seconde quel que soit le bouton. Choisir ne change rien.
3. **On fuit au lieu de répondre** : seule la lance transforme l'attaque du monstre en occasion. La Vouivre revue attaque 1,7 fois plus souvent : les autres armes passent donc plus de temps à rouler.
4. L'arrêt sur image à l'impact existe déjà (45 à 195 ms) : le manque vient des décisions, pas d'abord des effets.

## Les 14 armes de Wilds
« Touches » : décompte des touches et combinaisons utiles, hors déplacement et objets (c'est un décompte à nous, pas un chiffre publié). « Coût » : pour NOUS, d'après ce que le moteur sait déjà faire.
Toute NOUVELLE arme ajoute, en plus de ses coups, un chasseur animé dans Blender, 5 modèles (un par niveau), des icônes, un tutoriel et un robot.

| Arme | Archétype | Le moment fort | Touches | Se retrouve dans | Coût | Avis |
|---|---|---|---|---|---|---|
| Grande épée | un coup énorme, préparé | charge au bon éclat ; coup montant lancé DANS l'attaque, qui renverse le monstre (offset) | ~6 | Nodachi de Wild Hearts, épées lourdes des Souls | faible : charge et épaulée existent | **refaire en 1er** |
| Épée longue | duelliste à contres | un contre réussi monte la jauge d'un cran ; rouge : coups plus forts, puis dépense finale | ~6 | Katana karakuri de Wild Hearts (jauge remplie par les coups) | moyen (nouvelle arme) | **1re nouvelle arme** |
| Épée et bouclier | polyvalente | garde parfaite puis riposte, saut en recul | ~7 | la plupart des action-RPG | moyen | trop proche de la lance |
| Doubles lames | pression continue | mode démon qui vide l'endurance ; esquive parfaite = bonus | ~5 | Griffes de Wild Hearts, lames à chaînes de Dauntless | faible : Élan existe | **refaire en 2e** |
| Marteau | assommeur mobile | charge en marchant, lâchée au bon moment sur la tête | ~5 | Maul de Wild Hearts, marteau de Dauntless | moyen : l'étourdissement existe | **2e nouvelle arme** |
| Corne de chasse | soutien qui frappe | une suite de notes = un bonus pour l'équipe | ~7 | rare ailleurs | élevé | plus tard, pour la coop |
| Lance | mur qui riposte | garde tenue, garde parfaite, triple riposte | ~6 | Ombrelle de Wild Hearts (parade et jauge) | faible : tout existe | retouche légère |
| Lancecanon | garde et explosions | jauge remplie en frappant, deux gros tirs | ~7 | Hand Cannon de Wild Hearts, en partie | moyen | variante de lance, plus tard |
| Morpho-hache | deux formes | la hache remplit, l'épée dépense | ~6 | Switchglaive de Nioh 2 | élevé : deux jeux d'animations | plus tard |
| Volto-hache | deux formes et fioles | garde cachée dans les attaques | ~9 | rien d'aussi chargé | très élevé | non |
| Insectoglaive | aérienne | trois extraits à récolter | ~9 | rare ailleurs | très élevé : combat en l'air | non |
| Fusarbalète légère | tireur mobile | esquive qui tire, tir rapide | ~8 | jeux de tir | élevé : munitions | non : l'arc tient ce rôle |
| Fusarbalète lourde | artillerie | rafale, contre à bout portant | ~8 | jeux de tir | élevé | non |
| Arc | tir mobile | esquive parfaite qui garde la charge et rend l'endurance | ~10 | partout | faible | retouche, avec 4 touches |

## Ce que font d'autres jeux avec PEU de touches
- **Hades 1 et 2** : attaque, spécial, et un coup propre à chaque arme en sortie d'esquive ; tenir le bouton donne une autre version. Quatre gestes, aucune touche de plus. À prendre : **le coup en sortie de roulade**.
- **Dauntless** : coups simples et un « spécial » par arme, sur jauge. À prendre : **une jauge, une touche pour la dépenser**.
- **Wild Hearts** : chaque arme a UNE idée (jauge de la katana, parade de l'ombrelle). À prendre : une seule mécanique par arme.
- **Nioh 2** : trois postures par arme, et l'endurance récupérée par un appui au bon moment. Trop de touches pour nous ; **l'appui en rythme** se reprend.
- **V Rising** : deux compétences à recharge par arme. À éviter : nos sorts d'armure occupent déjà A, E, R, et une recharge ne récompense pas l'adresse.

## Les touches
Déjà prises sur un clavier français : ZQSD, Espace, Maj, les deux clics, F (Rupture), A E R (sorts), 1 et 2 (potions), X, G, Tab, molette. Les doigts sont pleins ; Ctrl est exclu (Ctrl+W ferme l'onglet) ; les boutons latéraux de souris manquent à beaucoup de gens.
**Proposition : aucune touche de plus.** La variété vient du contexte :
- **F devient « le grand coup »** : une plaie ouverte à portée, c'est la Rupture (comme aujourd'hui) ; sinon, jauge pleine, c'est le coup ultime de l'arme.
- **Clic en sortie de roulade** : un coup propre à chaque arme (avec Espace, déjà sous le pouce).
- **Relâcher au bon moment** (charge) et **clic droit dans l'attaque du monstre** (contre).
- Au téléphone : les mêmes quatre boutons.
À comparer : Wilds demande 6 touches de base à la mêlée, dont R pour la garde et Maj ou un bouton de souris pour le mode Focus. Notre visée à la souris rend ce mode inutile.

## Proposition
Trois règles communes : **une jauge visible** par arme, **une réponse** à l'attaque du monstre qui ouvre une grosse punition, **un coup ultime** sur F.
| Ordre | Arme | Jauge | Réponse | Coup ultime |
|---|---|---|---|---|
| 1 | Grande épée | les charges réussies | contre-taille : lâcher une charge dans l'attaque la brise et renverse le monstre | taille croisée, immense |
| 2 | Lames jumelles | les coups remplissent la fureur | esquive parfaite : la roulade tranche au passage | mode furie : tout s'accélère, l'endurance fond |
| 3 | Lance | les coups bloqués | la garde parfaite d'aujourd'hui | charge traversante |
| 4 | Arc | les tirs à bonne distance | esquive parfaite : garde la charge, rend l'endurance | flèche traceuse que les suivantes rejoignent |
| 5 | Katana (nouvelle) | trois crans, perdus avec le temps | contre : un pas en arrière qui tranche | saut et pluie d'entailles |
| 6 | Marteau (nouvelle) | la charge en marchant | contre montant, vers la tête | trois coups tournoyants |
Contrôle de chaque refonte, comme pour la Vouivre : temps mesurés, robot (durée du combat dans la même fourchette), toujours évitable avec 250 ms, puis essai par l'utilisateur AVANT de passer à la suivante.
Sauvegarde : aucune arme possédée n'est perdue, les niveaux et éléments ne changent pas.

## Fiabilité
Les pages sur Wilds n'ont pas pu être ouvertes (réseau) : tout vient des extraits d'un moteur de recherche. Les listes d'armes à offset se contredisent d'une source à l'autre ; la grande épée figure dans toutes. Aucune durée chiffrée n'a été trouvée.
Popularité (relevés NON officiels) : épée longue première (16 à 18 %), puis grande épée, doubles lames et arc (9 à 13 % chacun).
Liens : gamesradar.com (guides Wilds par arme), game8.co, icy-veins.com, monsterhunterwiki.org, techwiser.com, thenerdstash.com, deltiasgaming.com ; Hades : maxroll.gg, hades.fandom.com ; Nioh 2 : nioh2.wiki.fextralife.com ; Wild Hearts : ea.com, pcgamer.com, gamesradar.com ; Dauntless : gosunoob.com, pcgamesn.com ; V Rising : segmentnext.com.
