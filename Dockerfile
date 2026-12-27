FROM node:24-bookworm-slim AS base
WORKDIR /app
COPY package*.json ./

FROM base AS build
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM base AS runtime
ENV NODE_ENV=production HOST=0.0.0.0
RUN npm ci --omit=dev --no-audit --no-fund && mkdir data && chown node:node data
COPY server ./server
COPY src/game/engine.ts ./src/game/engine.ts
COPY src/game/setBreakdown.ts ./src/game/setBreakdown.ts
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "server/index.ts"]
