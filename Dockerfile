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
# COPY preserves restrictive checkout modes. Keep sources owned by root
# and let the runtime group read files and traverse directories.
RUN chgrp -R node package.json server src dist && chmod -R g=rX package.json server src dist
USER node
RUN test -r package.json && test -r server/index.ts && test -r src/game/engine.ts \
    && test -r dist/index.html && test -r dist/soc-icon.svg && test -w data && test ! -w server/index.ts
EXPOSE 3000
CMD ["node", "server/index.ts"]
