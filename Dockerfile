# Image de production Fayeeku : un seul conteneur sert l'API et l'interface construite.

# --- Étape 1 : construction de l'interface (Vite) ---
FROM node:22-alpine AS build
WORKDIR /app
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build

# --- Étape 2 : image d'exécution, dépendances de production uniquement ---
FROM node:22-alpine
WORKDIR /app
RUN apk add --no-cache openssl
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig.json ./
COPY server/src ./server/src
COPY --from=build /app/dist ./dist

# Identifiant du commit, transmis par le pipeline (affiché par /api/health)
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION

# Exécution sans les droits administrateur
RUN chown -R node:node /app
USER node
EXPOSE 4100
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:4100/api/health || exit 1

# Applique les migrations en attente, puis démarre le serveur
CMD ["sh", "-c", "npx prisma migrate deploy && node --import tsx server/src/index.ts"]
