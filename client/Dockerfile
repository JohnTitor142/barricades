# Contexte de construction : la racine du dépôt (le client importe shared/).
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY shared ./shared
COPY client ./client
RUN npm run build

FROM caddy:2-alpine
COPY --from=build /app/client/dist /srv
COPY client/Caddyfile /etc/caddy/Caddyfile
