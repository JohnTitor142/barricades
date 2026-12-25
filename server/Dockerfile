# Contexte de construction : la racine du dépôt (le serveur utilise les règles de shared/).
FROM node:22-alpine
WORKDIR /srv
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY shared/src ./shared/src
COPY server/src ./server/src
# Comptes et sauvegardes (SQLite) : /data est un volume Docker, il survit aux redéploiements. Le dossier appartient à
# « node » dans l'image : un volume neuf en hérite, le serveur peut y écrire.
RUN mkdir /data && chown node /data
ENV DATA_DIR=/data
VOLUME /data
USER node
# Node exécute le TypeScript directement. UN SEUL processus : l'état des parties vit en mémoire.
CMD ["node", "server/src/main.ts"]
