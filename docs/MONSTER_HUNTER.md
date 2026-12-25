# Monster Hunter : mécaniques à reprendre pour le jeu de boss

Document de recherche (25/12/2026). Deux sources de données, à ne pas confondre :
- **Vérifié dans notre code** : fichiers cités, lus directement.
- **Recherche web** : résumés de résultats de recherche. Les wikis (monsterhunterwiki.org, Fextralife Rise/World)
  étaient bloqués par le réseau de la session : **aucune page wiki n'a été lue en entier**. Les chiffres sont à
  revérifier avant usage. Pour une passe complète, autoriser ces trois hôtes dans les paramètres réseau de l'environnement.

## 0. Le « Stayer » : quoi ?

Aucune occurrence de « Stayer » dans le dépôt. Le fichier le plus proche est `shared/src/slayer.ts` (le chasseur de
la maquette 3D, avec ses trois armes). Ce document part de l'hypothèse que vous parlez de ce chasseur. Si c'est
autre chose, dites-le-moi et je corrige la section 3.

## 1. Ce que fait Monster Hunter : vue d'ensemble

- **Armes** : 14 types d'armes, chacun avec son moveset propre. Signatures citées par les sources (Wilds) :
  - Grande épée : charge avec armure (charge d'épaule), contre-attaque « Power Clash » (voir 2).
  - Épée longue : jauge de Spirit qui renforce les attaques.
  - Lames doubles : modes Démon / Archidémon, coûteux en endurance.
  - Hache-épée : bascule hache / épée. Le phial (World/Rise) n'est pas confirmé par nos sources.
  - Glaive insecte : jeu vertical et aérien.
  - Marteau, lance, gunlance, arc, bowgun, cor de chasse (mélodies), charge blade : **non traités** dans cette passe.
- **Déséquilibre et interruption** : le monstre a une jauge de « stun » (étourdissement). Elle monte sous les coups,
  surtout à la tête. Quand elle atteint son seuil, le monstre tombe étourdi. Le seuil monte à chaque stun, donc les
  stuns répétés deviennent plus durs. Le seuil de départ et le seuil maximal sont propres à chaque monstre.
- **Knockdown / KO** : Freedom Unite et World permettent un KO par frappes à la tête (étourdissement plus fort).
- **Parties cassables** : chaque partie (queue, cornes, pattes, ailes) a ses propres PV. La casser provoque un stagger.
- **Zones (hitzones)** : chaque zone a une valeur de dégâts multipliée par le coup, l'affûtage, l'élément. Le seuil
  « 45 » cité pour Rise ne vient que d'une source : **faible fiabilité**.
- **Affûtage (sharpness, World)** : baisse à chaque coup, se répare à la pierre. Multiplicateurs cités : 0,50 / 0,75 /
  1,00 / 1,05 / 1,20 / 1,32 (1,39 avec Iceborne). Source : snippet non vérifié.
- **Blessures (Wounds, Wilds)** : frapper la même zone crée une cicatrice, puis une blessure ouverte après un Focus
  Strike. Blessure ouverte ~90 s (une source dit 15 s après knockdown : contradiction). Son éclatement étourdit
  environ 1 à 2 s. Le nombre de coups nécessaires n'est donné par aucune source.
- **Tenderize / Wounding (World Iceborne)** : mécanisme différent des Wounds de Wilds, valeurs non trouvées.
- **Super / hyper armure** : pendant certains coups (charge de la grande épée, tackle), le chasseur n'est pas
  interrompu. Définition **contradictoire** selon les sources : « pas de flinch » ou « pas de knockback ». Hammer,
  lance et Guard Thrust : non trouvé.
- **Parades offensives** (Wilds) : Offset Attack (6 armes sur 14), contre-attaque qui déséquilibre. Power Clash : contre-
  attaque sur garde parfaite, avec un compteur de gardes qui augmente à chaque usage.
- **Interruption du chasseur** (Rise) : knockback (action brièvement interrompue), tripping (chute), stun.
- **Pièges** : Shock Trap (immobilise quelques secondes, immunités par monstre), Pitfall Trap (capture), Sonic Bomb et
  Flash Bomb (étourdissent ou désorientent), Thunder Barrel (accumule du stun à chaque coup). Sommeil, paralysie,
  tranquillisant, blast, bleed : non détaillés.
- **Mouvement du chasseur** : esquive avec i-frames (valeurs non trouvées), Clutch Claw (World Iceborne, accrocher une
  pièce), Wirebug (Rise/Wilds, aucune source exploitable), Focus (Wilds, détail non trouvé).

## 2. Ce qui interrompt le monstre aujourd'hui dans notre jeu

Vérifié dans le code :

- **Le boss n'est jamais interrompu.** `shared/src/boss.ts` : `hurtBoss()` fait seulement `hp -= damage` et
  ajoute à la menace. Pas de jauge de stun, pas de flinch, pas de seuil.
- **Le seul « arrêt » est visuel** : `CLAUDE.md` et `docs/BOSS.md` parlent d'un arrêt à l'impact côté client
  (secousse, hit-stop), qui ne fige que soi en réseau. Il n'affecte pas la simulation du monstre.
- **Pause entre attaques** : 1,2 s de repos (`REST_MS`, `endAttack`). C'est la seule fenêtre d'ouverture pour le
  chasseur.
- **Côté chasseur** : `shared/src/content/hunter.ts` (`hurtMs: 350`, étourdi après un coup ; `graceMs: 400`
  d'intouchabilité après). Roulade 500 ms.
- **Armure du chasseur** : `shared/src/content/greatsword.ts`, coup `tackle` avec `armor: true` (encaisse la charge
  d'épaule, moitié des dégâts reçus selon le README de la branche). Le recul est coupé pour les issues `armor`,
  `perfect`, `guard` (`client/src/maquette3d/main.ts`, fonction `hurt`).

## 3. Réponse à la question : ce que le Stayer peut faire au monstre

Aujourd'hui, **le chasseur ne peut ni étourdir, ni immobiliser, ni interrompre le monstre**. Il ne peut que :

| Action | Effet sur le monstre | Source |
|---|---|---|
| Entaille, puissante, vraie entaille (grande épée) | dégâts (34, 46, 75 base, × charge) | `greatsword.ts` |
| Charge d'épaule | dégâts et armure du chasseur, **aucun effet sur le monstre** | `greatsword.ts` |
| Balayage (clic droit) | dégâts | `greatsword.ts` |
| Garde parfaite + riposte | dégâts (92 pour la lance, selon la maquette) | `lance.ts` / `docs/BOSS.md` |

Résultat : l'unique levier de « pause » du monstre est son propre repos de 1,2 s. Une bonne part des dégâts tombe
dans ce repos (`docs/BOSS.md`). C'est le point de départ de la suite, pas une mécanique.

## 4. Idées transférables, classées par coût

Coût estimé pour notre base (`shared/` pur, 60 ticks/s, un test par règle).

| # | Idée (MH) | Ce qu'elle ferait chez nous | Coût |
|---|---|---|---|
| 1 | Jauge de stun par boss, seuil qui monte à chaque stun | `Boss.stun` + seuil + constante par boss | faible |
| 2 | Super armure pendant une attaque | Flag `armor` sur l'attaque du chasseur : pas de recul ni d'interruption | faible (déjà en partie) |
| 3 | Stun par partie cassable | PV par zone (tête, queue) ; zone détruite = stagger | moyen |
| 4 | Knockback léger, distinct du stun | Interruption courte de la prochaine action du boss | faible |
| 5 | Blessure ouverte après frappes répétées sur une zone | Compteur par zone, fenêtre de punition | moyen |
| 6 | Contre-attaque sur garde parfaite avec compteur de gardes | Déjà présent en version maquette (`perfect` : riposte) ; ajouter le compteur | moyen |
| 7 | Offset attack réservée à certaines armes | Tag par attaque (`offset: true`) | moyen |
| 8 | Piège qui immobilise brièvement, immunités par boss | Objet + état `held` + exceptions par boss | moyen |
| 9 | KO après stun critique, ouverture longue | Nouvel état `down` avec durée | moyen |
| 10 | Chaque bombe ajoute du stun | Dégâts non-PV : `stun` par coup | faible |
| 11 | Capture (filet) | Jauge de capture avant victoire | élevé |
| 12 | Affûtage qui baisse et se répare | Multiplicateur de dégâts par arme | faible, mais demande un outil |

**Ma recommandation pour le Stayer** : commencer par 1 et 2 (jauge de stun + armure réelle). Ce sont les deux
règles qui rendent la charge d'épaule et le repos du monstre utiles autrement qu'en dégâts. Chacune se mesure avec
`node tools/dodge.mjs` ou `tools/duel.mjs` avant d'être gardée.

## 5. À faire pour compléter cette recherche

1. Autoriser `monsterhunterwiki.org`, `monsterhunterrise.wiki.fextralife.com`, `monsterhunterworld.wiki.fextralife.com`
   dans l'environnement, puis relancer la recherche : les pages Wounds, Knockback, Sharpness, Armor et les fiches
   d'armes sont là.
2. Vérifier les valeurs chiffrées (seuils de stun, durées de blessure, multiplicateurs d'affûtage) avant de les
   reprendre dans `shared/src/content/`.
3. Compléter les armes non traitées (marteau, lance, cor de chasse, charge blade).
