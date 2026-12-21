# Crowd scene verifier (S29): long-lived worker next to the app. Build from the
# repo root: docker build -f docker/scene-verifier/Dockerfile -t anidev-scene-verifier .
# Docker Hub mirror: Hub auth outages must not block builds (same digest).
FROM mirror.gcr.io/oven/bun:1.4.5

RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NODE_ENV=production

COPY package.json bun.lock* ./
RUN bun install --production --frozen-lockfile --ignore-scripts

# Path aliases (@lib, @search, ...) resolve through tsconfig.json under Bun.
COPY tsconfig.json ./
COPY src ./src
COPY scripts/scene-index ./scripts/scene-index

RUN groupadd --system --gid 1001 bunjs \
  && useradd --system --uid 1001 --gid bunjs verifier \
  && mkdir -p /home/verifier && chown verifier:bunjs /home/verifier
USER verifier
ENV HOME=/home/verifier

# Continuous loop by default; append `--once` to drain the queue and exit.
CMD ["bun", "scripts/scene-index/crowd-verify.ts"]
