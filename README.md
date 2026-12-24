# Jeu de boss en coop (prototype P0)

Un personnage, un boss, des attaques qu'on lit et qu'on esquive. Voir [docs/BOSS.md](docs/BOSS.md).

```bash
npm install
npm run dev     # http://localhost:5180
npm test
```

Déploiement : push sur `main` -> GitHub Actions -> Coolify (`docker-compose.coolify.yml`, domaine du service `caddy`).
VPS sans Coolify : `DOMAIN=jeu.exemple.fr docker compose up -d --build`.
