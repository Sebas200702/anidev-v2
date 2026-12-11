# Production database replacement runbook

Replaces the production catalog database with the corrected, image-complete one
built locally. The maintainer runs this; agents never connect to production.

Safe only because production holds 0 users and 0 `watch_progress` rows
(confirmed by the maintainer). Re-check this in step 3: if any user data
exists, STOP, this runbook would destroy it.

Placeholders: `<prod-postgres-container>`, `<db>`, `<role>` (the app role),
`<superuser>`, `<app-service>`, `<scraper-service>`, `<redis-container>`,
`<base-url>`.

## Artifact

- File: `anidev-prod-20261211.dump` (`pg_dump -Fc --no-owner --no-privileges`)
- Size: 124921618 bytes (about 119 MiB)
- sha256: `d954c1686b87866bf28b0bbeb526c5b397641746eae2d5d82fd4badd104620c1`
- Excluded helper tables (scratch snapshots, not needed by the app):
  `ingest.anidb_title_before`, `ingest.bangumi_title_staging`,
  `ingest.bangumi_title_fill`, `ingest.kitsu_repair_changed`,
  `ingest.placeholder_media_before`, `ingest.music_dedupe_before`.
  `ingest.anime_mapping_reference`, `ingest.run`, `ingest.task` and
  `ingest.task_policy` ride along (the scraper resumes from them).
- Extensions required: `pg_trgm` (plus `plpgsql`).
- Migration ledger: `drizzle.__drizzle_migrations` holds all 25 journal entries
  (0000-0024) with the exact sha256 of each SQL file and the journal `when`
  value as `created_at`, so no migration is re-run after the restore.
- Verified locally: restored into a scratch DB, row counts equal the source
  for every table.

### What changed in this dump

- Kitsu mapping repair and integrity reconcile (scripts 06-09).
- Bangumi episode titles (the previous production dump lacked them).
- Placeholder cleanup: provider "no image" art deleted (MAL `questionmark_23`
  and site logo, AniList `default.jpg`); the scraper now blocks them on write.
- New images: AniList, Kitsu, AniDB cache, MAL galleries, MangaDex, ani.zip,
  Wikidata and Deezer.
- English logos first: `anime_media.language` (migration 0024) stores the
  upstream language, the app orders by priority, then eng, jpn, others.
- Staff `anilist_id`, manga `kitsu_id`, character `anidb_id` filled.
- Music duplicate merge: 1,720 duplicate tracks merged into survivors
  (28,305 to 26,585 tracks, 26,584 after the e2e song was removed).
- Search objects of migration 0020 (`search_query_stats`, five indexes) and the
  playback columns of 0022/0023 are part of the dump.
- Local e2e fixture rows (ids 999000001-999999999, `source = 'e2e'`) and the
  orphan `TestGenre` genre (990001) removed.

## 1. Prerequisites

1. The app branch `feat/image-coverage` is merged and deployed (migrations
   through `0024_hesitant_spencer_smythe`). Production already has 0022 and
   0023 applied by hand; the restore replaces that state, and the dump ledger
   already records them.
2. The scraper branches PR #21 `feat/kitsu-mapping-repair` and
   `feat/image-coverage` are merged and deployed BEFORE the scraper is
   resumed. The old scraper re-creates the Kitsu mapping defect and re-adds
   provider placeholders.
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
scp anidev-prod-20261211.dump <server>:/root/
sha256sum /root/anidev-prod-20261211.dump   # must equal the value above
docker cp /root/anidev-prod-20261211.dump <prod-postgres-container>:/tmp/
```

## 5. Restore

Option A (recreate the database; preferred):

```bash
docker exec <prod-postgres-container> psql -U <superuser> -d postgres -c \
  'drop database <db>' -c 'create database <db> owner <role>'
docker exec <prod-postgres-container> pg_restore -U <superuser> -d <db> \
  --no-owner --no-privileges --exit-on-error /tmp/anidev-prod-20261211.dump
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

Refresh planner statistics (a restore carries none):

```bash
docker exec <prod-postgres-container> psql -U <superuser> -d <db> -c 'ANALYZE'
```

## 6. Post-restore checks

```bash
psql -f scripts/db/audit/audit.sql -At -F, (against <db>) > audit-prod.csv
```

`audit.sql` is read-only. Every line must be 0 except the by-design ones below.

Migrations (the ledger already has every migration; nothing is left to apply):

```sql
select count(*) from drizzle.__drizzle_migrations;   -- 25
select id, left(hash, 12), created_at from drizzle.__drizzle_migrations
order by id desc limit 5;
-- 0024 ba202062350e / 1797004636263
-- 0023 b15bbd4f146c / 1796999197635
-- 0022 abd6658f63f3 / 1796999194849
-- 0021 1beb6a015396 / 1796936898373
-- 0020 f6e60db63274 / 1796919886940
```

(ids are not contiguous: the sequence skips 26-31; ignore them.) Optionally
confirm from the merged checkout that nothing is pending, passing the target
through `ENV_FILE` (`drizzle.config.ts` loads `.env` with `override: true`, so
an inline `DATABASE_URL=` silently hits the local database):

```bash
ENV_FILE=<prod-env-file> bunx drizzle-kit migrate   # exit 0, nothing to apply
```

Expected row counts:

| Table                                                                                          | Rows   |
| ---------------------------------------------------------------------------------------------- | ------ |
| public.anime                                                                                   | 31326  |
| public.anime_external_ids                                                                      | 31323  |
| public.anime_media                                                                             | 219117 |
| public.episode                                                                                 | 439435 |
| public.character                                                                               | 284312 |
| public.character_external                                                                      | 284312 |
| public.character_media                                                                         | 617876 |
| public.staff                                                                                   | 71566  |
| public.staff_media                                                                             | 78660  |
| public.manga                                                                                   | 87075  |
| public.manga_media                                                                             | 415382 |
| public.producer                                                                                | 3011   |
| public.producer_media                                                                          | 1767   |
| public.music                                                                                   | 26584  |
| public.music_media                                                                             | 17189  |
| public.music_stream                                                                            | 22929  |
| public.music_resolution                                                                        | 19845  |
| public.artist                                                                                  | 14506  |
| public.search_query_stats                                                                      | 0      |
| ingest.anime_mapping_reference                                                                 | 30665  |
| ingest.run                                                                                     | 90     |
| ingest.task                                                                                    | 345179 |
| drizzle.__drizzle_migrations                                                                   | 25     |
| user, session, account, verification, user_anime_list, watch_progress, search_history, profile | 0      |

Every table in the dump (all must match):

| Table                          | Rows   |
| ------------------------------ | ------ |
| drizzle.__drizzle_migrations   | 25     |
| ingest.anime_mapping_reference | 30665  |
| ingest.run                     | 90     |
| ingest.task                    | 345179 |
| ingest.task_policy             | 0      |
| public.account                 | 0      |
| public.anime                   | 31326  |
| public.anime_character         | 307807 |
| public.anime_demographic       | 11795  |
| public.anime_external_ids      | 31323  |
| public.anime_external_link     | 28060  |
| public.anime_genre             | 44239  |
| public.anime_media             | 219117 |
| public.anime_music             | 28252  |
| public.anime_producer          | 61304  |
| public.anime_relation          | 27691  |
| public.anime_staff             | 82953  |
| public.anime_theme             | 28535  |
| public.anime_title_synonym     | 194858 |
| public.artist                  | 14506  |
| public.character               | 284312 |
| public.character_external      | 284312 |
| public.character_media         | 617876 |
| public.character_nickname      | 5263   |
| public.character_voice_actor   | 380748 |
| public.demographic             | 7      |
| public.episode                 | 439435 |
| public.episode_media           | 122004 |
| public.episode_source          | 315    |
| public.episode_subtitle        | 2276   |
| public.genre                   | 22     |
| public.manga                   | 87075  |
| public.manga_character         | 235533 |
| public.manga_demographic       | 31912  |
| public.manga_external_ids      | 87075  |
| public.manga_external_link     | 67332  |
| public.manga_genre             | 157562 |
| public.manga_media             | 415382 |
| public.manga_producer          | 60916  |
| public.manga_relation          | 32490  |
| public.manga_staff             | 213418 |
| public.manga_theme             | 47072  |
| public.manga_title_synonym     | 196371 |
| public.miruro_episode          | 0      |
| public.miruro_episode_subtitle | 0      |
| public.miruro_title            | 22     |
| public.music                   | 26584  |
| public.music_artist            | 34071  |
| public.music_media             | 17189  |
| public.music_resolution        | 19845  |
| public.music_stream            | 22929  |
| public.music_version           | 17064  |
| public.producer                | 3011   |
| public.producer_media          | 1767   |
| public.producer_title          | 4278   |
| public.profile                 | 0      |
| public.search_history          | 0      |
| public.search_query_stats      | 0      |
| public.session                 | 0      |
| public.staff                   | 71566  |
| public.staff_alternative_name  | 21561  |
| public.staff_media             | 78660  |
| public.theme                   | 52     |
| public.user                    | 0      |
| public.user_anime_list         | 0      |
| public.verification            | 0      |
| public.watch_progress          | 0      |

Media checks:

```sql
-- clearlogo by language
select coalesce(language, 'NULL'), count(*) from anime_media
where media_type = 'clearlogo' group by 1 order by 2 desc limit 3;
-- NULL 3453, eng 3046, jpn 1212
select count(distinct anime_id) from anime_media
where media_type = 'clearlogo' and language = 'eng';        -- 1688
select count(*) from character_media
where src ilike '%questionmark_23%' or src ilike '%/default.jpg%'; -- 0
select count(*) from staff where anilist_id is not null;            -- 23677
select count(*) from manga_external_ids where kitsu_id is not null; -- 53166
select count(*) from character_external where anidb_id is not null; -- 4949
select count(*) from anime_media where source = 'e2e';              -- 0
```

Tracks: `select count(*) from music` = 26584 (the merge removed 1,720 duplicates
from 28,305); `anime_music` = 28252; "LOST IN PARADISE" (Jujutsu Kaisen) is a
single row, id 1000070462.

Audit lines that are non-zero by design (all others are 0): coverage
`airing_anime_broadcast_day_null` 265, `anime_score_null` 10691,
`anime_without_studio_role` 12482, `character_without_about` 109359,
`episode_aired_outside_anime_range` 2357, `episode_over_anime_limit` 20,
`episode_placeholder_title` 215416, `staff_without_about` 28805; duplicates
`anime_music_sequence_collisions` 4; parental `null_rating_erotica_genre` 85;
fixtures: none (the e2e rows and the orphan `TestGenre` genre were removed,
so every `*_e2e_ids` line is 0).

## 7. Redis cleanup

Cached media and carousels still describe the old catalog. Delete only these
key families with SCAN (never `FLUSHALL`, never `KEYS`). Keep `src-fail:*`
(source failure memory) and `rl:*` (rate limits):

```bash
for pattern in 'anime:carousel:*' 'optimized:*' 'raw:*' 'meta:*'; do
  docker exec <redis-container> redis-cli --scan --pattern "$pattern" \
    | xargs -r -n 500 docker exec -i <redis-container> redis-cli del
done
```

If `redis-cli` needs auth, add `-a "$REDIS_PASSWORD"` to both calls (do not
paste the password into shared logs). Dragonfly accepts the same commands.

## 8. Start and smoke-test

Start `<app-service>` (not the scraper yet), then:

```bash
curl -fsS <base-url>/api/health/readiness           # 200, all components up
curl -fsS <base-url>/api/anime/52991/full | head -c 2000   # corrected data
```

Open an episode list (for example `/api/anime/52991/episodes`) and check the
titles are real, not `Episode NN`, for the aired episodes. Open a character
and a staff page and confirm images load and no `questionmark` art appears; open
an anime with an English clearlogo (for example mal_id 1535) and confirm the
logo is the English one.

## 9. Resume the scraper

Only after the scraper branches are deployed (step 1.2). Start
`<scraper-service>` with `SCRAPER_MODE` set exactly as before the stop.
Watch its first run for new Kitsu mapping collisions and new placeholder
rows: re-run `audit.sql` and the placeholder check from step 6 and compare.

## 10. Optional: AniDB image complement

The last image source was not run locally because AniDB allows about one
request per 2.5 seconds with no proxies (about 8 hours). Run it on production
once the scraper is stable:

```bash
ANIDB_CLIENT=<client> ANIDB_CLIENTVER=<version> bun run images:anidb
```

Needs `ANIDB_CLIENT` / `ANIDB_CLIENTVER` (registered AniDB client). The run is
resumable (cached XML), so it may be stopped and restarted. Check that the
`images:*` script lines exist in `package.json` first: the parent adds them and
they must be reviewed before use.

## 11. Rollback

Restore the step 3 backup the same way as step 5 (Option A), using
`/root/<db>-before-promote.dump`, re-grant, re-check, then restart the app
and the scraper. Because production has no user data, nothing written
between restore and rollback needs preserving. The backup predates this dump
(no `anime_media.language` column, ledger possibly lacking 0020-0024):
reconcile its ledger by hand as in the previous runbook before starting the
new app build, then redo step 7.

## 12. Cleanup

Remove `/tmp/anidev-prod-20261211.dump` from the container and the dumps from
`/root` once the new state is confirmed.
