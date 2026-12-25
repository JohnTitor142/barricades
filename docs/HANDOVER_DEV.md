# Handover : développement du jeu de boss

Pour l'agent dev qui reprend le code. Écrit le 25/12/2026, à l'issue de la session de recherche Monster Hunter.
Lire d'abord `CLAUDE.md` (contexte, commandes, déploiement), puis `docs/BOSS.md` (décisions et état), puis ce fichier.

## 1. Où on en est

Branche de travail : `claude/adoring-meitner-14qn6q` (ne pas pousser sur `main` sans accord : un push sur `main`
remplace le jeu en ligne). `docs/BOSS.md` cite aussi `claude/adoring-brahmagupta-7urq62` : c'est une ancienne branche,
à ignorer sauf accord contraire.

Derniers commits utiles :
- `5078bf0` règle d'étourdissement (`shared/src/stagger.ts`) + plan Monster Hunter dans `docs/BOSS.md`.
- `b844b53`, `fdeb60d`, `251e9e4` : recherche Monster Hunter dans `docs/MONSTER_HUNTER.md`.

Tests : `npm test` = 63 tests, tous verts. `npm run typecheck` OK. Après un clone neuf, `npm install` est nécessaire
(sinon les tests serveur et le typecheck échouent sur des modules absents).

## 2. Ce qui est fait

- **Règle d'étourdissement, pure, non branchée** : `shared/src/stagger.ts` (+ `shared/test/stagger.test.ts`, 6 tests).
  - `hitStagger(s, damage, {head, back})` : une jauge se remplit sous les dégâts ; les coups dans le dos comptent
    `backFactor` (1,5) ; une fois la jauge pleine, seul un coup à la tête déclenche ; `stunMs` = 7500.
  - Chaque étourdissement suivant demande `growth` (0,5) de plus, sans baisse dans le temps.
  - Toutes les valeurs (`STAGGER`) sont PROVISOIRES.
  - Aucun autre fichier ne l'utilise encore.

## 3. Ce qu'il faut faire (dans l'ordre)

### 3.1 Brancher l'étourdissement (prochaine étape)
1. **Simulation du monstre** : `shared/src/boss.ts`. Ajouter `stagger: Stagger` à `Boss` (initialisé par `createStagger()`
   dans `createBoss`). Pendant `stunned()`, le monstre ne lance rien, ne marche pas, ne se tourne pas. Faire passer le
   temps avec `tickStagger` dans `moveBoss`. Attention : `hurtBoss` doit devenir l'endroit où la règle est appelée,
   avec la tête et le dos connus (voir 3.1 point 2).
2. **Serveur** : `server/src/rooms.ts` ligne ~101, `hurtBoss(room.boss, damage, player.id)`. Le serveur ne connaît
   aujourd'hui que les dégâts, pas la zone touchée. Il faut transmettre `head` (et `back`) depuis le client dans le
   message `hit` (`shared/src/protocol.ts`, changer `PROTOCOL` car le format change). Ne pas faire confiance au client
   aveuglément : c'est déjà le principe du projet (triche possible, assumée, voir `docs/BOSS.md`, section coop).
3. **Maquette 3D** : `client/src/maquette3d/main.ts`, autour de la ligne 286-303 (`part.factor > 1` = tête, dégâts
   `cut.damage * part.factor`). Le dos : à calculer à partir de l'angle entre le chasseur et l'orientation du monstre
   (`boss.sim.facing`). Vérifier l'orientation : le monstre est à 0 = +y.
4. **Tests** : ajouter dans `shared/test/` un test de la simulation : un monstre étourdi ne frappe pas pendant
   `stunMs`, puis reprend. Puis `node tools/coop.mjs` (deux vraies pages + serveur, Playwright) pour vérifier l'accord
   serveur / page.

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
- Le coup dans le dos : fixe, ou dépendant de l'angle exact ? (Actuellement : à décider au branchement.)
- Le « Stayer » dont on parle : pas de trace dans le code ; `shared/src/slayer.ts` (le chasseur de la maquette) est
  supposé. À confirmer.
- Sources Wilds : le wiki monsterhunterwiki.org bloque l'accès automatisé (Cloudflare). Les pages Wilds ne sont pas lues.
  Les valeurs Wilds ne doivent pas être reprises sans vérification.

## 6. Limites de cette session de recherche

- Les pages lues sont celles des wikis Fextralife Rise et World. Elles sont citées dans `docs/MONSTER_HUNTER.md`.
- Les valeurs de stun et d'Exhaust par monstre ne sont pas extraites.
- Les armes non traitées : marteau, lance, cor de chasse, charge blade.
