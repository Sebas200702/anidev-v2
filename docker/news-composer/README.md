# News composer container

Long-lived worker (`scripts/news/worker.ts`) that writes the drafts of news
stories on a schedule. It does not read the feeds (the scraper does) and does
not decide what publishes (the composer service does). The app runtime image
ships no scripts, hence this separate image.

## Build (repo root)

```bash
docker build -f docker/news-composer/Dockerfile -t anidev-news-composer .
```

## Run (Dokploy VPS)

```bash
docker run -d --name anidev-news-composer --restart unless-stopped \
  --stop-timeout 70 --network dokploy-network --env-file <file> \
  anidev-news-composer
```

One round and exit (non-zero on failure):

```bash
docker run --rm --network dokploy-network --env-file <file> \
  anidev-news-composer bun scripts/news/worker.ts --once
```

Stop it with `docker stop anidev-news-composer`: the wait ends at once and a
running round has up to 60 s to finish (hence `--stop-timeout 70`).

## Environment

Required (validated on import by `@config/env`): `DATABASE_URL`, `REDIS_URL`,
`APP_BASE_URL`, `BETTER_AUTH_SECRET`; the same values as the app.

| Variable                       | Value                                 |
| ------------------------------ | ------------------------------------- |
| `AI_*`                         | The app's AI provider keys            |
| `NEWS_AUTO_PUBLISH`            | As in the app; read by the service    |
| `CLOUDFLARE_ZONE_ID`           | Optional, purges published pages      |
| `CLOUDFLARE_PURGE_TOKEN`       | Optional, together with the zone id   |
| `NEWS_WORKER_INTERVAL_MINUTES` | Optional, default 30, minimum 5       |
| `NEWS_WORKER_LIMIT`            | Optional, drafts per round, default 5 |

A round first reads again the drafts nobody could check for lack of AI quota
(up to `NEWS_WORKER_LIMIT`, no rewriting), then writes new ones. Without
`NEWS_AUTO_PUBLISH=true` it publishes nothing, and it never discards; with it,
drafts stopped by the daily limit are judged again too. Its log line is
`news-worker round=done stored=.. seen=.. rechecked=.. published=..`.

Containers never run a round at the same time (PostgreSQL advisory lock). A
failed round is logged by error name and the next wait doubles, up to 2 hours.
When the AI quota is exhausted the worker waits for the next interval.
