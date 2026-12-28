# Jeu de boss en coop (ex-Barricade) — contexte pour Claude Code

Jeu PvE en coop dans le navigateur, 1 à 4 joueurs, contre des boss uniquement : combat lourd et engagé (inspirations :
Dark Souls, Monster Hunter, patterns de Realm of the Mad God). Médiéval-fantastique, contenu original.
Le dépôt a d'abord hébergé Barricade (jeu d'infection zombie), effacé le 24/12/2026 : dernier commit `914ad57`.
Nom du dépôt, CI et déploiement Coolify sont conservés.

## Qui travaille avec toi
Ingénieur QA qui connaît Python mais débute en développement de jeu et en TypeScript : explique brièvement les notions,
avance par petites étapes testables, mesure avant de conclure. On parle français.

## Décisions, étapes et état : [docs/BOSS.md](docs/BOSS.md)

## Ajouter un monstre : [docs/MONSTRES.md](docs/MONSTRES.md)

## Refonte des armes (proposition) : [docs/ARMES.md](docs/ARMES.md)

## Graphismes : étude, ambiance, impact et décors : [docs/GRAPHISMES.md](docs/GRAPHISMES.md)

## Rendu Three.js : ouvrir le skill avant de coder
Avant de modifier l'affichage dans `client/`, ouvrir de soi-même le skill qui correspond, sans que l'utilisateur le demande :
`threejs-animation`, `threejs-shaders`, `threejs-lighting`, `threejs-geometry`, `threejs-performance` (`.claude/skills/`).

## Architecture (TypeScript partout)
- `shared/` : simulation PURE (aucune entrée-sortie, ni horloge, ni affichage), 60 ticks/s ; valeurs de jeu dans
  `src/content/`. `client/` : Three.js + Vite (`index.html` = le jeu,
  `src/maquette3d/` ; `p0.html` = ancien prototype PixiJS). `server/` : Node, exécute le TypeScript directement (`/health`,
  `/ws` : salons de coop, `/api` : comptes, base SQLite dans `DATA_DIR`).
- Les règles vont dans `shared/` avec un test. Chaque attaque de boss doit rester évitable avec 250 ms de réaction.

## Commandes (racine, Node >= 22.18)
`npm install`, `npm run dev` (http://localhost:5180), `npm run server`, `npm test`, `npm run typecheck`, `npm run build`,
`npm run windows` (tolérance de la roulade), `node tools/coop.mjs` (coop de bout en bout, Playwright), `node tools/bourg.mjs` (le bourg à deux), `node tools/lieux.mjs` (menus de ses lieux), `node tools/ville.mjs <dossier>` (visite du bourg), `node tools/cheval.mjs` (la monture), `node tools/camera.mjs` (caméra), `node tools/visee.mjs` (arc), `node tools/tactile.mjs` (téléphone), `node tools/butin.mjs` (butin), `node tools/chasse.mjs` (dépeçage et récolte), `node tools/lecons.mjs` (tutoriel), `node tools/equipement.mjs` (menu, potions, comptes), `node tools/effets.mjs` (effets des attaques), `node tools/traine.mjs` (traînée des armes), `node tools/gestes.mjs <arme> sortie.png` (poses de chaque coup ; `corps` : course, roulade, chutes), `node tools/pieges.mjs` (pièges et capture), `node tools/icones.mjs` (refait les icônes et portraits du menu, à relancer après un ajout),
`node tools/voir.mjs <monstre> sortie.png` (planche contact de ses animations), `node tools/dodge.mjs <monstre>` (esquive), `node tools/carnet.mjs [monstre]` (refait les films du carnet), `node tools/feuilleter.mjs` (contrôle du carnet), `node tools/portee.mjs` (parties à hauteur d'épée), `node tools/duel.mjs <monstre>` (un robot le combat ; `tous` : une ligne par monstre), `node tools/meute.mjs` (chaque monstre à deux joueurs). La coop demande `server` ET `dev`.

## Déploiement
En ligne : https://barricade.212.227.181.202.sslip.io (Coolify, `docker-compose.coolify.yml`). Un push sur `main`
teste (`.github/workflows/ci.yml`) puis REMPLACE le jeu en ligne. Ne jamais toucher aux autres services du VPS.
Le volume `barricade_data` porte les comptes des joueurs : ne jamais le supprimer ni le renommer.
`/health` donne l'empreinte du code du serveur (`server/src/empreinte.ts`) et la date de la dernière copie des comptes. La CI ne dit
« en ligne » que si la page ET l'empreinte sont les bonnes ; elle ne voit pas un changement des seuls Dockerfile, Caddyfile ou compose.
