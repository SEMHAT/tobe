# ToBe pour un serveur classique (Oracle Cloud, processeur ARM ou x86).
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/core/package.json packages/core/
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci
COPY . .
RUN npm run build -w web && rm -rf dist && cp -r web/dist dist && mv dist/index.html dist/app.html
ENV NODE_ENV=production PORT=8787
EXPOSE 8787
CMD ["npx", "tsx", "vm/server.ts"]
