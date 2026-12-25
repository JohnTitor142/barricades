# Handover : développement du jeu de boss

Pour l'agent dev qui reprend le code. Écrit le 25/12/2026, à l'issue de la session de recherche Monster Hunter.
Lire d'abord `CLAUDE.md` (contexte, commandes, déploiement), puis `docs/BOSS.md` (décisions et état), puis ce fichier.

## 1. Où on en est (mis à jour le 25/12/2026, après branchement)

Branche de travail : `claude/adoring-brahmagupta-7urq62`, qui contient tout `claude/adoring-meitner-14qn6q` et la suite. Ne pas pousser
sur `main` sans accord : cela remplace le jeu en ligne. Après un clone neuf : `npm install`, puis `npm test` et `npm run typecheck`.

## 2. Ce qui est fait

- **Étourdissement branché** partout (monstre, serveur, page, animations, jauge à l'écran) : voir `docs/BOSS.md`, plan Monster Hunter.
- **Trois attaques à distance de la Vouivre** et changement de cible au hasard : voir `docs/BOSS.md`, « Projectiles et cible ».
- `PROTOCOL` = 2. Le serveur recevait déjà la tête (`part`) ; seul le dos manquait.

## 3. Ce qu'il faut faire (dans l'ordre)

### 3.2 Ensuite, par ordre du plan (`docs/BOSS.md`, section Monster Hunter)
2. Armure réelle du `tackle` (grande épée, `shared/src/content/greatsword.ts`, `armor: true`) : vérifier qu'il n'y a ni
   recul ni interruption, sans invulnérabilité.
3. Parties cassables : PV par zone. Une zone détruite = stagger (2e étape de la jauge).
4. Blessure ouverte après frappes répétées sur une zone.
5. Garde parfaite à compteur (type Power Clash).
6. Coups d'arme qui désaxent (offset), réservés à certaines armes.
7. Piège qui immobilise (immunités par monstre).
8. Capture (plus tard, coût élevé).

Ne pas réintroduire de knockback sur le monstre : les sources le disent réservé au chasseur (`docs/MONSTER_HUNTER.md`).

## 4. Règles du projet à respecter

- Les règles vont dans `shared/` (pure, aucune horloge ni affichage) avec un test.
- Chaque attaque de boss doit rester évitable avec 250 ms de réaction. Un nouvel étourdissement ne doit pas rendre
  une attaque injouable ; vérifier avec `npm run windows` ou `node tools/dodge.mjs`.
- Mesurer avant de garder : `node tools/duel.mjs [vouivre|behemoth] [epee|lames|lance] [secondes]` (robot).
  Les valeurs `STAGGER` se règlent avec ces mesures, pas à l'œil.
- Si le format de message réseau change : incrémenter `PROTOCOL` (`shared/src/protocol.ts`).
- Commits : message en français, pied de page `Co-Authored-By` et `Claude-Session` comme dans les commits existants.
- Pas de push sur `main` sans accord de l'utilisateur. Un push sur `main` déclenche le déploiement en ligne.

## 5. Questions ouvertes (à trancher avec l'utilisateur)

- Un étourdissement se dissipe-t-il avec le temps si la jauge n'est pas remplie ? (Non dans la règle actuelle.)
- Le coup dans le dos est fixe : x 1,5 au-delà d'environ 110° de l'avant du monstre. À confirmer en jouant.
- Le « Stayer » dont on parle : pas de trace dans le code ; `shared/src/slayer.ts` (le chasseur de la maquette) est
  supposé. À confirmer.
- Sources Wilds : le wiki monsterhunterwiki.org bloque l'accès automatisé (Cloudflare). Les pages Wilds ne sont pas lues.
  Les valeurs Wilds ne doivent pas être reprises sans vérification.

## 6. Limites de cette session de recherche

- Les pages lues sont celles des wikis Fextralife Rise et World. Elles sont citées dans `docs/MONSTER_HUNTER.md`.
- Les valeurs de stun et d'Exhaust par monstre ne sont pas extraites.
- Les armes non traitées : marteau, lance, cor de chasse, charge blade.
