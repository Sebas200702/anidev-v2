# Docker Hub mirror: Hub auth outages must not block builds (same digest).
FROM mirror.gcr.io/oven/bun:1.5.0 AS base
WORKDIR /app

FROM base AS install
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile --ignore-scripts

FROM base AS build
# `dist/server/entry.mjs` is the Bun.serve entrypoint (server/astro-entry.ts).
COPY --from=install /app/node_modules ./node_modules
COPY . .
ENV NODE_ENV=production
# env.ts validates eagerly at import during the build; supply valid placeholders
# (runtime uses real values from the container/environment).
ARG DATABASE_URL=postgres://x:x@localhost:5432/x
ARG REDIS_URL=redis://localhost:6379
ARG APP_BASE_URL=http://localhost:3000
ARG BETTER_AUTH_SECRET=build-time-placeholder-at-least-32-chars
# Optional: bake the browser error-capture DSN into the client bundle. Empty by
# default (no browser reporting); pass `--build-arg PUBLIC_SENTRY_DSN=…` to
# enable it — see docs/monitoring.md.
ARG PUBLIC_SENTRY_DSN=
# Optional: id of the AniDev Cast receiver; empty keeps the default receiver.
ARG PUBLIC_CAST_APP_ID=
ENV DATABASE_URL=$DATABASE_URL \
    REDIS_URL=$REDIS_URL \
    APP_BASE_URL=$APP_BASE_URL \
    BETTER_AUTH_SECRET=$BETTER_AUTH_SECRET \
    PUBLIC_SENTRY_DSN=$PUBLIC_SENTRY_DSN \
    PUBLIC_CAST_APP_ID=$PUBLIC_CAST_APP_ID
RUN bun run build

FROM base AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

RUN groupadd --system --gid 1001 bunjs \
  && useradd --system --uid 1001 --gid bunjs astro

# Runtime installs production dependencies only (devDependencies stay in the
# build stage); the Bun server (server/astro-entry.ts, bundled into dist/server/entry.mjs)
# needs no build tooling to run.
COPY --from=build /app/package.json /app/bun.lock* ./
RUN bun install --production --frozen-lockfile --ignore-scripts
COPY --from=build --chown=astro:bunjs /app/dist ./dist

# Optimized /media image cache. Production mounts an empty named volume here;
# Docker seeds it with this directory's ownership, so the non-root user can write.
RUN mkdir -p /var/cache/anidev-media \
  && chown astro:bunjs /var/cache/anidev-media
ENV MEDIA_CACHE_DIR=/var/cache/anidev-media

USER astro

EXPOSE 3000

# No curl in the image: probe the liveness route with Bun's built-in fetch.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["bun", "-e", "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

# Sentry 11 on Bun 1.5 needs the diagnostics-channel preload to record spans.
CMD ["bun", "run", "--preload", "@sentry/bun/import", "dist/server/entry.mjs"]
