# Scene verifier container

Long-lived worker for the crowd scene verifier (S29,
`scripts/scene-index/crowd-verify.ts`). It pops browser-contributed frame
batches from Dragonfly, spot-checks them against the real stream (ffmpeg) and
writes accepted frames to PostgreSQL. The app runtime image ships neither
scripts nor ffmpeg, hence this separate image.

## Build (repo root)

```bash
docker build -f docker/scene-verifier/Dockerfile -t anidev-scene-verifier .
```

## Run (Dokploy VPS)

```bash
docker run -d --name anidev-scene-verifier --restart unless-stopped \
  --network dokploy-network --env-file <file> anidev-scene-verifier
```

Default command is the continuous loop. For a one-shot drain append
`bun scripts/scene-index/crowd-verify.ts --once` (also `--k 5 --min-match 3`).

## Environment

Required (validated on import by `@config/env`):

| Variable             | Value                                                    |
| -------------------- | -------------------------------------------------------- |
| `DATABASE_URL`       | Production PostgreSQL (same as the app)                  |
| `REDIS_URL`          | Production Dragonfly (same queue the app pushes to)      |
| `APP_BASE_URL`       | Any valid URL (same as the app; only validated)          |
| `BETTER_AUTH_SECRET` | >= 32 chars (same as the app; only validated)            |
| `SCENE_APP_URL`      | App inside the network, e.g. `http://<app-service>:3000` |

Same as the app, needed to resolve and decode streams: `STREAM_SIGNING_SECRET`,
`PROVIDER_SERVICE_URL`, `PROVIDER_SERVICE_SECRET`, `MIRURO_SEAL_KEY`,
`PROXY_POOL_URLS` / `PROXY_POOL_FILE` (only the ones the app uses for streams).
Optional: `SCENE_CROWD_SECRET` (IP-hash secret used to flag rejected
contributors; must equal the app's), `FFMPEG_THREADS` (default 1).

`SCENE_APP_URL` must be reachable from the container: use the app's service
name on `dokploy-network` (find it with
`docker ps --format '{{.Names}}' | grep -i anidev`, or the Dokploy app's
"App Name"). Without it the default is `http://localhost:4321`, which is wrong
inside a container.
