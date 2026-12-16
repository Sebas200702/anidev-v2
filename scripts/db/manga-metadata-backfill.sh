#!/usr/bin/env bash
# Manga chapter metadata: migration + batch ingest + backfill, end to end.
#
# Steps (each idempotent; rerun the script to resume):
#   1. (optional, local only) --restore-dump PATH: restore a production
#      pg_dump (custom format, .gz allowed) into the local container DB. The
#      current DB is RENAMED to <db>_pre_restore_<UTC stamp> first, never dropped.
#      Uses the postgres:18 client image, so a dump from a newer server
#      restores into the local PG16 server.
#   2. bun run db:migrate (applies 0037_manga_chapter_metadata and anything
#      else pending; production may use odd/tasks/manga-chapter-metadata-prod.sql).
#   3. Scraper: seed one mangaMetadata task per manga, then drain the queue in
#      rounds until nothing is pending (or --rounds is reached).
#   4. Spread the 180-day refresh dates, so the works do not all fall due on
#      the same day.
#   5. Print the coverage report.
#
# Usage:
#   DATABASE_URL=postgres://user:pass@127.0.0.1:5432/anidev \
#   SCRAPER_DIR=../anime-scraper-v2 \
#   bash scripts/db/manga-metadata-backfill.sh [--restore-dump PATH] [--skip-migrate]
#        [--skip-seed] [--rounds N] [--budget N] [--deadline SECONDS]
#
# Env: CONTAINER (default anidev-v2-postgres-1), DOCKER_NETWORK (default
# anidev-v2_default), PG_HOST_IN_NETWORK (default postgres) for the restore;
# MANGA_METADATA_MAX_WORKERS and the per-host MANGA_METADATA_* budgets pass
# through to the scraper.
set -euo pipefail
umask 077

DUMP=''
MIGRATE=true
SEED=true
ROUNDS=1000
BUDGET=5000
DEADLINE=3600
CONTAINER="${CONTAINER:-anidev-v2-postgres-1}"
DOCKER_NETWORK="${DOCKER_NETWORK:-anidev-v2_default}"
PG_HOST_IN_NETWORK="${PG_HOST_IN_NETWORK:-postgres}"
SCRAPER_DIR="${SCRAPER_DIR:-../anime-scraper-v2}"
: "${DATABASE_URL:?DATABASE_URL is required}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --restore-dump) DUMP="$2"; shift 2 ;;
    --skip-migrate) MIGRATE=false; shift ;;
    --skip-seed) SEED=false; shift ;;
    --rounds) ROUNDS="$2"; shift 2 ;;
    --budget) BUDGET="$2"; shift 2 ;;
    --deadline) DEADLINE="$2"; shift 2 ;;
    *) echo "unknown arg: $1" >&2; exit 1 ;;
  esac
done

# postgres://user:pass@host:port/db -> libpq vars (credentials stay out of ps).
re='^postgres(ql)?://([^:]+):([^@]*)@[^/]+/([^?]+)'
[[ "$DATABASE_URL" =~ $re ]] || { echo "unparsable DATABASE_URL" >&2; exit 1; }
PGUSER="${BASH_REMATCH[2]}"
PGPASSWORD="${BASH_REMATCH[3]}"
PGDB="${BASH_REMATCH[4]}"
export PGPASSWORD

psql_local() { docker exec -i "$CONTAINER" psql -U "$PGUSER" -v ON_ERROR_STOP=1 "$@"; }
log() { printf '\n== %s  %s\n' "$(date -u +%H:%M:%S)" "$*"; }

if [[ -n "$DUMP" ]]; then
  [[ -f "$DUMP" ]] || { echo "dump not found: $DUMP" >&2; exit 1; }
  BACKUP="${PGDB}_pre_restore_$(date -u +%Y%m%d%H%M)"
  log "restore: renaming $PGDB -> $BACKUP, then restoring $DUMP"
  psql_local -d postgres -c "select pg_terminate_backend(pid) from pg_stat_activity where datname = '$PGDB' and pid <> pg_backend_pid()" >/dev/null
  psql_local -d postgres -c "ALTER DATABASE \"$PGDB\" RENAME TO \"$BACKUP\"" -c "CREATE DATABASE \"$PGDB\""
  reader=(cat "$DUMP"); [[ "$DUMP" == *.gz ]] && reader=(gzip -dc "$DUMP")
  # Version-only errors (e.g. PG17+ SET transaction_timeout) are reported, not fatal.
  "${reader[@]}" | MSYS_NO_PATHCONV=1 docker run --rm -i --network "$DOCKER_NETWORK" \
    -e PGPASSWORD postgres:18-alpine \
    pg_restore -h "$PG_HOST_IN_NETWORK" -U "$PGUSER" -d "$PGDB" --no-owner --no-privileges \
    || echo "pg_restore reported errors (see above); continuing"
fi

if $MIGRATE; then
  log "migrate"
  bun run db:migrate
fi

log "scraper at $SCRAPER_DIR"
cd "$SCRAPER_DIR"
if $SEED; then
  log "seed mangaMetadata tasks"
  bun src/scripts/initializeMangaMetadataTasks.ts
fi

pending() {
  docker exec -i "$CONTAINER" psql -U "$PGUSER" -d "$PGDB" -Atc \
    "select count(*) from ingest.task where source = 'mangaMetadata' and status in ('pending', 'in_progress')"
}

for ((round = 1; round <= ROUNDS; round++)); do
  left="$(pending)"
  log "round $round: $left tasks pending"
  [[ "$left" == "0" ]] && break
  bun src/scripts/incremental.ts --drain --sources=mangaMetadata \
    --budget="$BUDGET" --deadline="$DEADLINE" || echo "drain round failed; retrying next round"
done

log "spread refresh dates"
bun src/scripts/spreadMangaMetadataRefresh.ts

log "coverage"
docker exec -i "$CONTAINER" psql -U "$PGUSER" -d "$PGDB" <<'SQL'
select status, count(*) from ingest.task where source = 'mangaMetadata' group by 1 order by 1;
select count(distinct manga_id) mangas, count(*) chapters, count(published_at) dated,
       count(*) filter (where published_official) official, count(title) titled,
       count(volume) with_volume
from manga_chapter_info;
select count(*) volume_covers from manga_volume_info;
select count(*) publication_rows from manga_publication_info;
SQL
