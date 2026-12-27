# News composer: long-lived worker next to the app. Build from the repo root:
# docker build -f docker/news-composer/Dockerfile -t anidev-news-composer .
# Docker Hub mirror: Hub auth outages must not block builds (same digest).
FROM mirror.gcr.io/oven/bun:1.5.0

WORKDIR /app
ENV NODE_ENV=production

COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile --ignore-scripts

# Path aliases (@lib, @news, ...) resolve through tsconfig.json under Bun.
COPY tsconfig.json ./
COPY src ./src
COPY scripts/news ./scripts/news

RUN groupadd --system --gid 1001 bunjs \
  && useradd --system --uid 1001 --gid bunjs composer \
  && mkdir -p /home/composer && chown composer:bunjs /home/composer
USER composer
ENV HOME=/home/composer

# Continuous loop by default; append `--once` to run one round and exit.
CMD ["bun", "scripts/news/worker.ts"]
