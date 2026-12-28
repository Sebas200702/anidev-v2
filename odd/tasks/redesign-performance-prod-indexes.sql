-- T22 / S18: indexes of the landing format counts (production).
-- Same indexes as drizzle/0066_safe_type_indexes.sql, built without blocking
-- writers. Production has no migration command: run this file by hand.
--
-- Order: run it BEFORE deploying the app. The indexes change no result and the
-- running version uses them too, so running it after the deploy is also safe
-- (the pages are just slower until then).
--
-- Run with psql in autocommit (the default). CREATE INDEX CONCURRENTLY cannot
-- run in a transaction: do NOT pass --single-transaction or -1.
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f redesign-performance-prod-indexes.sql
--
-- lock_timeout: a build that waits more than 10 s behind a long scraper
-- transaction fails instead of queueing. A failed concurrent build leaves an
-- INVALID index, which IF NOT EXISTS then skips: drop it (see Rollback) and run
-- the file again. The last query must return no row.
--
-- Migration 0066 uses IF NOT EXISTS: where this file already ran, `db:migrate`
-- skips both statements (a notice, no error). It still takes a SHARE lock on
-- `anime` and `manga` for an instant, so it can wait behind a running write.
-- On a database without the indexes, 0066 builds them inside a transaction and
-- blocks writes to those tables while it does.
--
-- Measured on a copy of the catalog (execution time, shared buffers):
--   manga types count   70 ms / 6787  ->  9 ms / 282   (2.0 MB index)
--   anime format count  33 ms / 2376  ->  5 ms / 28    (224 kB index)
--   manga magazines    147 ms / 16540 -> 88 ms / 10766 (uses the manga one)

SET lock_timeout = '10s';

CREATE INDEX CONCURRENTLY IF NOT EXISTS manga_safe_type_members_idx
  ON manga (type, members DESC NULLS LAST, mal_id) WHERE NOT is_adult;
ANALYZE manga;

CREATE INDEX CONCURRENTLY IF NOT EXISTS anime_safe_type_idx
  ON anime (type) WHERE NOT is_adult;
ANALYZE anime;

SELECT indexrelid::regclass AS invalid_index FROM pg_index
  WHERE NOT indisvalid AND indexrelid::regclass::text IN
    ('manga_safe_type_members_idx', 'anime_safe_type_idx');

-- Rollback (also autocommit; safe with either app version):
--   DROP INDEX CONCURRENTLY IF EXISTS manga_safe_type_members_idx;
--   DROP INDEX CONCURRENTLY IF EXISTS anime_safe_type_idx;
