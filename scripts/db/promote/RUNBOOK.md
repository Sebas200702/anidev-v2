# Production database replacement runbook

Replaces the production catalog database with the corrected one built locally
(Kitsu mapping repair plus integrity fixes, reconcile scripts 06-09).
The maintainer runs this; agents never connect to production.

Safe only because production holds 0 users and 0 `watch_progress` rows
(confirmed by the maintainer). Re-check this in step 3: if any user data
exists, STOP, this runbook would destroy it.

Placeholders: `<prod-postgres-container>`, `<db>`, `<role>` (the app role),
`<superuser>`, `<app-service>`, `<scraper-service>`, `<base-url>`.

## Artifact

- File: `anidev-prod-20261210.dump` (`pg_dump -Fc --no-owner --no-privileges`)
- Size: 113253311 bytes (about 108 MiB)
- sha256: `33e8986b66de5256267084fa6522f05313de6e012dae90458170047fb6b83262`
- Excluded helper tables: `ingest.anidb_title_before`,
  `ingest.bangumi_title_staging`, `ingest.bangumi_title_fill`,
  `ingest.kitsu_repair_changed` (scratch; 06 recreates the last one).
- Extensions required: `pg_trgm` (plus `plpgsql`).
- Verified locally: restored into a scratch DB, row counts equal the source
  for every table, reconcile 06-09 report 0 fixes, `audit.sql` output
  identical.

## 1. Prerequisites

1. The app branch is merged and deployed. The build must include both
   `0020_gigantic_omega_sentinel` (search) and
   `0021_vocabulary_check_constraints` (vocabulary).
2. The scraper branches are merged and deployed BEFORE the scraper is resumed.
   The old scraper re-creates the Kitsu mapping defect.
3. The dump is on your workstation and `sha256sum` matches the value above.

## 2. Stop writers

Stop `<scraper-service>` first, then `<app-service>` (Dokploy UI or CLI).
Confirm no connections remain:

```bash
docker exec <prod-postgres-container> psql -U <superuser> -d <db> -Atc \
  "select count(*) from pg_stat_activity where datname = '<db>' and pid <> pg_backend_pid()"
```

Expected: `0`. If not, terminate them with `pg_terminate_backend`.

## 3. Back up production and copy it off the server

```bash
docker exec <prod-postgres-container> pg_dump -U <superuser> -d <db> -Fc \
  --no-owner --no-privileges > /root/<db>-before-promote.dump
sha256sum /root/<db>-before-promote.dump
```

Copy it off the server (scp/rsync) and verify the sha256 on the receiving
side. Confirm there is no user data to lose:

```bash
docker exec <prod-postgres-container> psql -U <superuser> -d <db> -Atc \
  'select (select count(*) from "user"), (select count(*) from watch_progress)'
```

Expected: `0|0`. Anything else: STOP.

## 4. Copy the new dump and verify it

```bash
scp anidev-prod-20261210.dump <server>:/root/
sha256sum /root/anidev-prod-20261210.dump   # must equal the value above
docker cp /root/anidev-prod-20261210.dump <prod-postgres-container>:/tmp/
```

## 5. Restore

Option A (recreate the database; preferred):

```bash
docker exec <prod-postgres-container> psql -U <superuser> -d postgres -c \
  'drop database <db>' -c 'create database <db> owner <role>'
docker exec <prod-postgres-container> pg_restore -U <superuser> -d <db> \
  --no-owner --no-privileges --exit-on-error /tmp/anidev-prod-20261210.dump
```

Option B (in place, keeps the database object):

```bash
docker exec <prod-postgres-container> pg_restore -U <superuser> -d <db> \
  --clean --if-exists --no-owner --no-privileges /tmp/anidev-prod-20261210.dump
```

Objects are then owned by the restoring superuser. Re-grant to the app role:

```sql
ALTER DATABASE <db> OWNER TO <role>;
GRANT ALL ON SCHEMA public, drizzle, ingest TO <role>;
GRANT ALL ON ALL TABLES IN SCHEMA public, drizzle, ingest TO <role>;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public, drizzle, ingest TO <role>;
-- or ALTER TABLE ... OWNER TO <role> for every table if the app runs DDL
```

Ensure extensions (needs a superuser; no-op if present):

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

## 6. Post-restore checks

```bash
psql -f scripts/db/audit/audit.sql -At -F, (against <db>) > audit-prod.csv
```

`audit.sql` is read-only. It must equal the reference output below.

Migrations:

```sql
select count(*) from drizzle.__drizzle_migrations;   -- 21 (dump ledger ends at the vocabulary row)
```

Expected row counts:

| Table                                                                                          | Rows   |
| ---------------------------------------------------------------------------------------------- | ------ |
| public.anime                                                                                   | 31330  |
| public.anime_external_ids                                                                      | 31323  |
| public.episode                                                                                 | 439438 |
| public.character                                                                               | 284313 |
| public.manga                                                                                   | 87076  |
| public.staff                                                                                   | 71567  |
| public.music                                                                                   | 28305  |
| public.artist                                                                                  | 14507  |
| public.producer                                                                                | 3012   |
| ingest.anime_mapping_reference                                                                 | 30665  |
| ingest.run                                                                                     | 89     |
| ingest.task                                                                                    | 343221 |
| drizzle.__drizzle_migrations                                                                   | 21     |
| user, session, account, verification, user_anime_list, watch_progress, search_history, profile | 0      |

Audit lines that are non-zero by design (all others are 0): coverage
`airing_anime_broadcast_day_null` 265, `anime_score_null` 10691,
`anime_without_studio_role` 12485, `character_without_about` 109360,
`episode_aired_outside_anime_range` 2357, `episode_over_anime_limit` 20,
`episode_placeholder_title` 215416, `staff_without_about` 28806; duplicates
`anime_music_sequence_collisions` 4; parental `null_rating_erotica_genre` 85;
fixtures (e2e rows, ids 999000000-999999999) `anime_e2e_ids` 4,
`character_e2e_ids` 1, `genre_e2e_ids` 2, `manga_e2e_ids` 1,
`music_e2e_ids` 1, `producer_e2e_ids` 1, `staff_e2e_ids` 1. The e2e fixture
rows ride along in the dump; delete them separately if production must not
show them.

## 7. Reconcile the drizzle ledger (search 0020, vocabulary 0021)

Production already applied `0020_gigantic_omega_sentinel` (search; hash prefix
`f6e60db63274`, `created_at` 1796919886940): table `search_query_stats` and
indexes `anime_mal_id_rating_members_idx`, `anime_title_lower_idx`,
`anime_title_english_lower_idx`, `artist_name_trgm_idx`,
`music_title_search_trgm_idx`. The restore replaced that state with the dump,
which was taken before the search migration existed in it:

- the dump has the search objects absent and no search row in
  `drizzle.__drizzle_migrations`;
- the dump's ledger ends with the vocabulary migration, recorded under its old
  name (hash prefix `1beb6a015396`, `created_at` 1796849534281). Its CHECK
  constraints already exist in the dump.

Do NOT run a bare `drizzle-kit migrate`: it would apply 0020 and then try to
apply 0021 again, and fail because the constraints already exist.

In the merged branch the vocabulary migration is `0021` and its journal `when`
is 1796936898373, greater than the search `when` (1796919886940). The SQL file is
byte-identical to the old one, so its hash is unchanged (sha256 below); only
`created_at` has to move, or the migrator would skip it. File hashes (drizzle
hashes the file contents):

- 0020 `drizzle/0020_gigantic_omega_sentinel.sql`:
  `f6e60db632745a2d607539efc4e0c745713b44387901fdd2004093fd77fd2736`
- 0021 `drizzle/0021_vocabulary_check_constraints.sql`:
  `1beb6a015396a8391ea22eb24d5e35e82806e61ab1c801c527a772b1185c380d`

Check them from the merged checkout before running anything:

```bash
sha256sum drizzle/0020_gigantic_omega_sentinel.sql \
  drizzle/0021_vocabulary_check_constraints.sql
```

Build one script and run it in a single transaction, from a checkout of the
merged branch (the app build deployed in step 1.1), with `<prod-env-file>` a
prod env file kept outside the repo (its `DATABASE_URL` points at `<db>` as
`<role>`):

```bash
{
  echo 'BEGIN;'
  sed 's/--> statement-breakpoint//' drizzle/0020_gigantic_omega_sentinel.sql
  echo "INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ('f6e60db632745a2d607539efc4e0c745713b44387901fdd2004093fd77fd2736', 1796919886940);"
  echo "UPDATE drizzle.__drizzle_migrations SET hash = '1beb6a015396a8391ea22eb24d5e35e82806e61ab1c801c527a772b1185c380d', created_at = 1796936898373 WHERE hash = '1beb6a015396a8391ea22eb24d5e35e82806e61ab1c801c527a772b1185c380d';"
  echo 'COMMIT;'
} > reconcile-ledger.sql
docker cp reconcile-ledger.sql <prod-postgres-container>:/tmp/
docker exec <prod-postgres-container> psql -U <superuser> -d <db> \
  -v ON_ERROR_STOP=1 -f /tmp/reconcile-ledger.sql
```

The script is, in order: BEGIN; the six statements of the 0020 file (create
`search_query_stats` and the five indexes); the ledger INSERT for 0020; the
ledger UPDATE for the vocabulary row (matched by its hash, which is the same
before and after because the bytes are identical, so only `created_at`
changes); COMMIT. `ON_ERROR_STOP` aborts on the first error and the open
transaction rolls back, leaving the database as restored. The statements run
as `<superuser>`; if the app role must own the new table and indexes, re-run
the step 5 grants afterwards.

To see a failure's real error without committing, replace the final `COMMIT;`
with `ROLLBACK;` in `reconcile-ledger.sql` and run it once as a dry run.

Then confirm nothing is left to apply. From the same checkout:

```bash
ENV_FILE=<prod-env-file> bunx drizzle-kit migrate
```

It must exit 0 with nothing to apply.

Warning: `drizzle.config.ts` loads `.env` with `override: true`. An inline
`DATABASE_URL=... bunx drizzle-kit migrate` is overridden and silently hits
the local database. Always pass the target through `ENV_FILE`.

If `drizzle-kit migrate` exits 1 with no message, dry-run the pending SQL in
psql against `<db>` as described above to see the real error.

Verify:

```sql
SELECT id, left(hash, 12), created_at FROM drizzle.__drizzle_migrations
ORDER BY id DESC LIMIT 3;
-- expect rows: f6e60db63274 / 1796919886940 and 1beb6a015396 / 1796936898373
SELECT to_regclass('search_query_stats');   -- search_query_stats
SELECT count(*) FROM pg_indexes WHERE indexname IN (
  'anime_mal_id_rating_members_idx', 'anime_title_lower_idx',
  'anime_title_english_lower_idx', 'artist_name_trgm_idx',
  'music_title_search_trgm_idx');           -- 5
```

After this step `drizzle.__drizzle_migrations` holds one more row than the
step 6 count: 22 (the step 6 count stays 21).

## 8. Start and smoke-test

Start `<app-service>` (not the scraper yet), then:

```bash
curl -fsS <base-url>/api/health/readiness           # 200, all components up
curl -fsS <base-url>/api/anime/52991/full | head -c 2000   # corrected data
```

Open an episode list (for example `/api/anime/52991/episodes`) and check the
titles are real, not `Episode NN`, for the aired episodes.

## 9. Resume the scraper

Only after the scraper branches are deployed (step 1.2). Start
`<scraper-service>` with `SCRAPER_MODE` set exactly as before the stop.
Watch its first run for new Kitsu mapping collisions: re-run `audit.sql`
and compare.

## 10. Rollback

Restore the step 3 backup the same way as step 5 (Option A), using
`/root/<db>-before-promote.dump`, re-grant, re-check, then restart the app
and the scraper. Because production has no user data, nothing written
between restore and rollback needs preserving.
The step 3 backup already contains the search migration (0020), so a rollback
does not need step 7. It predates the vocabulary CHECK constraints: the app
build's own migration run applies 0021 to it normally.

## 11. Cleanup

Remove `/tmp/anidev-prod-20261210.dump` from the container and the dumps from
`/root` once the new state is confirmed.
