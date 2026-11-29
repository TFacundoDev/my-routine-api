# syntax=docker/dockerfile:1

# Imagen de la API (ADR 0008). Tres etapas: dependencias, compilación y ejecución.
FROM node:22-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && pnpm prune --prod --ignore-scripts

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/drizzle ./drizzle
COPY --from=build --chown=node:node /app/package.json ./
# Sin privilegios de root.
USER node
EXPOSE 3000
# Las migraciones se corren aparte, como paso del despliegue: `node dist/migrate.js` (ADR 0005).
CMD ["node", "dist/main.js"]
