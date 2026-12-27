# Runbook: release rollback

## Rule

Releases are cut automatically on merge to `master` (`deploy.yml`): every
releasable merge gets a `vX.Y.Z` tag, a GitHub Release and the image tag
`:vX.Y.Z`. Roll back by redeploying the previous image tag — never by
reverting migrations.

## Roll back a deploy

```bash
# Tags on GHCR are :vX.Y.Z, :latest, :<sha> (see deploy.yml)
docker pull ghcr.io/<owner>/anidev-v2:<previous-version>
# point the Dokploy app's image (Docker source) at that tag and redeploy
```

## Picture URLs (`r=`)

Picture URLs carry a revision `r` (`MEDIA_REVISION` in
`src/shared/utils/media-revision.ts`) and, for stored pictures, a tag `v`; the
route answers a tagged one as immutable for a year. A build from before the
route knew `r` ignores it and still answers a year, so during a rollback below
that release the edge can keep an old picture under a new URL. A rollback below
it therefore requires a bump of `r` afterwards: raise `MEDIA_REVISION` in the
next deploy, so every page asks for URLs nothing has cached.

The same applies after `drizzle/manual/media-revision-undo.sql`, or after
restoring the database to an earlier state: entity revisions (`e=`) go back to
numbers that browsers already hold pictures under, so raise `MEDIA_REVISION`.

## Migrations

Migrations in this repo are **additive-only** (indexes, new tables/columns,
unique indexes after a duplicate pre-check). Rolling back the image never
requires rolling back the schema: old code runs fine against additive
changes. Destructive DDL is out of scope for agents — the maintainer performs
it manually outside this repo.

## After rollback

1. Confirm `/api/health/readiness` is 200.
2. Watch the 5xx-rate alert (15 min).
3. File a follow-up: root-cause + re-release plan.

## Cloudflare HTML cache purge

The origin tags cacheable HTML with `Cache-Tag: html`. After the Dokploy deploy,
`deploy.yml` first polls `/api/health/version` (every 10 s, up to 10 min) until
production reports the deployed version, then purges that tag so Cloudflare never serves HTML that references
deleted `/_astro/*` assets. Both steps use `continue-on-error`, so a failure is
visible but never blocks `release`. Required repository secrets (the purge is
skipped with a warning when either is empty):

- `CF_ZONE_ID`: the zone ID of the site.
- `CF_API_TOKEN`: API token with permission Zone, Cache Purge.

Manual purge: `POST /client/v4/zones/{zone_id}/purge_cache` with `{"tags":["html"]}`.
