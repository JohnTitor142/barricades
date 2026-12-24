# Contexte de construction : la racine du dépôt (le serveur utilisera shared/ à l'étape P1).
FROM node:22-alpine
WORKDIR /srv
COPY package.json ./
COPY shared/src ./shared/src
COPY server/src ./server/src
USER node
# Node exécute le TypeScript directement. UN SEUL processus : l'état des parties vivra en mémoire.
CMD ["node", "server/src/main.ts"]
