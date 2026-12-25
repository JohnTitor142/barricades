# Contexte de construction : la racine du dépôt (le serveur utilise les règles de shared/).
FROM node:22-alpine
WORKDIR /srv
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY shared/src ./shared/src
COPY server/src ./server/src
USER node
# Node exécute le TypeScript directement. UN SEUL processus : l'état des parties vit en mémoire.
CMD ["node", "server/src/main.ts"]
