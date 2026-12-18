#!/usr/bin/env bash
# Exports the manga metadata backfill as one psql script, migration 0037
# included, so production loads the data instead of repeating ~87k works of API
# requests.
#
#   bash scripts/db/export-manga-metadata.sh OUT.sql.gz
#   gzip -dc OUT.sql.gz | psql "$TARGET_DATABASE_URL"
#
# The output needs migrations 0032-0036 and the scraper's ingest schema on the
# target and can be applied again. A first short transaction applies 0037 and
# records it in the drizzle ledger when the target lacks it, so a later
# `db:migrate` skips it; it commits before the data, so its exclusive lock on
# manga_external_ids does not block the app during the load. The second one
# writes only the manga metadata tables, the three crosswalk ids and the
# mangaMetadata tasks.
# Rows the target refreshed after the export, and stored ids, are kept. Works
# the target does not have are skipped.
#
# Chapters the target has and the export lacks are deleted when they are older
# than the local run of their manga: the scraper only deletes the chapters it
# proved false. Deploy the scraper with that fix before loading the file, or
# its next run stores them again.
#
# Env: CONTAINER (default anidev-v2-postgres-1), PGUSER and PGDATABASE (default
# anidev): the local database to read.
set -euo pipefail
OUT="${1:?usage: export-manga-metadata.sh OUT.sql.gz}"
CONTAINER="${CONTAINER:-anidev-v2-postgres-1}"
DB_USER="${PGUSER:-anidev}"
DB="${PGDATABASE:-anidev}"

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TAG='0037_manga_chapter_metadata'
MIGRATION="$ROOT/drizzle/$TAG.sql"
JOURNAL="$ROOT/drizzle/meta/_journal.json"

# Journal `when` of the migrations whose tag matches the pattern, one per line.
journal_when() {
  local pattern="$1"
  grep -B1 -E "\"tag\": \"($pattern)" "$JOURNAL" | sed -n 's/.*"when": \([0-9]*\).*/\1/p'
}

copy_out() {
  local query="$1"
  docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB" -v ON_ERROR_STOP=1 -qAtc "COPY ($query) TO STDOUT"
}

# staged NAME "column definitions" "select": a temp table plus its rows.
staged() {
  local name="$1" columns="$2" query="$3"
  printf '\nCREATE TEMP TABLE %s (%s) ON COMMIT DROP;\nCOPY %s FROM stdin;\n' "$name" "$columns" "$name"
  copy_out "$query"
  printf '\\.\nANALYZE %s;\n' "$name"
}

# Migration 0037 verbatim plus its ledger row, only when the target lacks it.
# Drizzle skips every migration older than the newest ledger row, so recording
# 0037 before 0032-0036 would lose those: the script stops instead.
migration() {
  local previous when hash
  previous="$(journal_when '003[2-6]_' | paste -sd, -)"
  when="$(journal_when "$TAG")"
  hash="$(sha256sum "$MIGRATION" | cut -d' ' -f1)"
  [[ "$previous" == *,*,*,*,* && -n "$when" ]] || { echo "0032-0037 not found in $JOURNAL" >&2; return 1; }
  cat <<SQL
SELECT to_regclass('public.manga_chapter_info') IS NULL AS needs_migration \\gset
\\if :needs_migration
DO \$guard\$
BEGIN
  IF (SELECT count(DISTINCT created_at) FROM drizzle.__drizzle_migrations
      WHERE created_at IN ($previous)) < 5 THEN
    RAISE EXCEPTION 'migrations 0032-0036 are missing: run bun run db:migrate first';
  END IF;
END
\$guard\$;
SQL
  sed 's/--> statement-breakpoint//' "$MIGRATION"
  printf '\nINSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES (%s, %s);\n\\endif\n' "'$hash'" "$when"
}

emit() {
  cat <<'SQL'
\set ON_ERROR_STOP on
SET client_encoding = 'UTF8';
BEGIN;
DO $guard$
BEGIN
  IF to_regclass('ingest.task') IS NULL THEN
    RAISE EXCEPTION 'ingest.task is missing: start the scraper once first';
  END IF;
END
$guard$;
SQL

  migration
  printf 'COMMIT;\n\nBEGIN;\n'

  staged s_ids 'manga_id int, mangadex_id text, mangaupdates_id bigint, mangabaka_id int' \
    'SELECT manga_id, mangadex_id, mangaupdates_id, mangabaka_id FROM manga_external_ids WHERE coalesce(mangadex_id, mangaupdates_id::text, mangabaka_id::text) IS NOT NULL ORDER BY 1'
  cat <<'SQL'
INSERT INTO manga_external_ids AS t (manga_id, mangadex_id, mangaupdates_id, mangabaka_id, created_at, updated_at)
SELECT s.*, now(), now() FROM s_ids s JOIN manga m ON m.mal_id = s.manga_id
ON CONFLICT (manga_id) DO UPDATE SET
  mangadex_id = coalesce(t.mangadex_id, excluded.mangadex_id),
  mangaupdates_id = coalesce(t.mangaupdates_id, excluded.mangaupdates_id),
  mangabaka_id = coalesce(t.mangabaka_id, excluded.mangabaka_id),
  updated_at = now();
SQL

  upsert manga_publication_info 'manga_id' \
    'latest_chapter latest_chapter_at final_volume total_chapters licensed scanlation_completed anime_start anime_end publishers magazines sources updated_at'
  upsert manga_volume_info 'manga_id, volume' 'cover_url cover_locale sources updated_at'
  upsert manga_chapter_info 'manga_id, number' \
    'volume title title_native published_at published_official published_by page_count sources updated_at'

  staged s_task 'task_type text, entity_id text, payload jsonb, priority int, last_scraped_at timestamptz, refresh_after timestamptz' \
    "SELECT task_type, entity_id, payload, priority, last_scraped_at, refresh_after FROM ingest.task WHERE source = 'mangaMetadata' AND status = 'completed' ORDER BY id"
  cat <<'SQL'
DELETE FROM manga_chapter_info t USING s_task s
WHERE t.manga_id = (s.payload->>'mangaId')::int
  AND t.updated_at < s.last_scraped_at
  AND NOT EXISTS (SELECT 1 FROM s_manga_chapter_info c
                  WHERE c.manga_id = t.manga_id AND c.number = t.number);

SQL

  cat <<'SQL'
INSERT INTO ingest.task AS t (source, task_type, entity_id, payload, priority, status, last_scraped_at, refresh_after)
SELECT 'mangaMetadata', s.task_type, s.entity_id, s.payload, s.priority, 'completed', s.last_scraped_at, s.refresh_after
FROM s_task s JOIN manga m ON m.mal_id = (s.payload->>'mangaId')::int
ON CONFLICT (source, task_type, entity_id) DO UPDATE SET
  status = 'completed', attempts = 0, leased_until = NULL, last_error = NULL,
  last_scraped_at = excluded.last_scraped_at, refresh_after = excluded.refresh_after, updated_at = now()
WHERE t.status <> 'in_progress'
  AND (t.last_scraped_at IS NULL OR t.last_scraped_at < excluded.last_scraped_at);
COMMIT;

ANALYZE manga_chapter_info, manga_volume_info, manga_publication_info, manga_external_ids;
SELECT (SELECT count(*) FROM manga_chapter_info) AS chapters,
       (SELECT count(*) FROM manga_volume_info) AS volume_covers,
       (SELECT count(*) FROM manga_publication_info) AS publications,
       (SELECT count(*) FROM manga_external_ids WHERE mangaupdates_id IS NOT NULL) AS mangaupdates_ids,
       (SELECT count(*) FROM ingest.task WHERE source = 'mangaMetadata' AND status = 'completed') AS tasks_done;
SQL
}

# upsert TABLE "key columns" "other columns": newer rows on the target win.
upsert() {
  local table="$1" key="$2" names="$3" set='' col
  local cols="${names// /, }"
  for col in $names; do set+="${set:+, }$col = excluded.$col"; done
  printf '\nCREATE TEMP TABLE s_%s ON COMMIT DROP AS SELECT %s, %s FROM %s LIMIT 0;\nCOPY s_%s FROM stdin;\n' \
    "$table" "$key" "$cols" "$table" "$table"
  copy_out "SELECT $key, $cols FROM $table ORDER BY $key"
  printf '\\.\nANALYZE s_%s;\nINSERT INTO %s AS t (%s, %s)\nSELECT s.* FROM s_%s s JOIN manga m ON m.mal_id = s.manga_id\nON CONFLICT (%s) DO UPDATE SET %s\nWHERE t.updated_at < excluded.updated_at;\n' \
    "$table" "$table" "$key" "$cols" "$table" "$key" "$set"
}

emit | gzip -9 > "$OUT.partial"
mv "$OUT.partial" "$OUT"
echo "wrote $OUT"
