# syntax=docker/dockerfile:1
# Ein Dockerfile, vier Ziele: `migration` (Migrationen und Seeds), `studio`,
# `worker` (Publikationsaufträge) und `website` (öffentliche Website).

FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/studio/package.json apps/studio/
COPY packages/database/package.json packages/database/
COPY packages/core/package.json packages/core/
COPY packages/ai/package.json packages/ai/
COPY packages/design/package.json packages/design/
COPY packages/migration/package.json packages/migration/
COPY apps/website/package.json apps/website/
COPY apps/worker/package.json apps/worker/
RUN pnpm install --frozen-lockfile

FROM deps AS sources
COPY . .

FROM sources AS migration
USER node
CMD ["sh", "-c", "pnpm db:migrate && if [ \"$SC_SEED\" = \"true\" ]; then pnpm db:seed; fi"]

FROM sources AS build
ENV NEXT_TELEMETRY_DISABLED=1 SC_STANDALONE=1
RUN pnpm --filter @solutioncontent/studio build && pnpm --filter @solutioncontent/website build

FROM node:22-alpine AS studio
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/studio/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/studio/.next/static ./apps/studio/.next/static
RUN mkdir -p /app/ablage && chown node:node /app/ablage
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "apps/studio/server.js"]

# Worker: läuft aus den Quellen (tsx), gleiche Abhängigkeiten wie die Migration.
FROM sources AS worker
USER node
CMD ["pnpm", "--filter", "@solutioncontent/worker", "start"]

# Öffentliche Website: braucht weder Studio noch Datenbank, nur den Speicher mit den Snapshots.
FROM node:22-alpine AS website
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3001 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/website/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/website/.next/static ./apps/website/.next/static
USER node
EXPOSE 3001
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -qO- http://127.0.0.1:3001/api/health || exit 1
CMD ["node", "apps/website/server.js"]
