# ToBe sur Google Cloud Run.
# Même code que sur Vercel (api/handler.ts, api/seo.ts) ; vm/server.ts reprend les réécritures de vercel.json.
# Étape 1 : construction de l'application web et du serveur (un seul fichier, sans dépendances à installer).
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/core/package.json packages/core/
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build -w web \
 && rm -rf dist && cp -r web/dist dist && mv dist/index.html dist/app.html \
 && npx esbuild vm/server.ts --bundle --platform=node --target=node22 --format=cjs --outfile=server.cjs

# Étape 2 : image légère (démarrage rapide quand Cloud Run réveille le service).
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist ./dist
COPY --from=build /app/server.cjs ./server.cjs
USER node
# Cloud Run fournit la variable PORT (8080) ; le serveur l'écoute.
CMD ["node", "server.cjs"]
