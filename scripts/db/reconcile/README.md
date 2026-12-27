# Catalog reconcile scripts

Idempotent SQL that fixes the inconsistencies reported by
`scripts/db/audit/audit.sql`. Each script is one transaction
(`BEGIN … COMMIT`), prints per-step counts as `NOTICE` lines, and a second run
changes 0 rows. E2E fixture rows (ids `999000000..999999999`) are never touched.

## Order

1. `01-vocabulary.sql` — character roles, relation types, `manga.status`,
   `music.type`, case-duplicate collapse, self-relations.

2. `02-entities.sql` — AniList-synthetic twins and duplicates: characters
   (by `anilist_id`), music (fuzzy, high-confidence only), artists, title
   synonyms. Producers are only reported.

3. `03-taxonomy.sql` — themes/demographics stored as genres move to their own
   link tables (by name, plus the anime-only 41/42 id correction); junk and
   same-name genres are collapsed.

4. `04-music.sql` — real-vs-real duplicate songs: the same anime scraped the
   same song twice (see below).

5. `05-manual.sql` — the manual cases the maintainer decided (see below).

6. `06-kitsu-mapping.sql` — repairs the wrong Kitsu / TVDB ids and drops the
   episodes they brought in (see below). Needs the scraper loader first.

7. `07-integrity-fixes.sql` — deterministic date/year/episode fixes (see below).
   Runs after 06 and after the episode refill (scraper S6).

8. `08-integrity-fixes-2.sql` — second deterministic pass: episode titles and
   dates, inverse relations, AniList "Narrator" id, Hentai rating, Hobby Japan
   and Nintama merges (see below). Runs after 07 and after the ani.zip date
   refresh. **Re-run 01–05 after 08** (the scraper re-writes taxonomy links).

9. `09-integrity-fixes-3.sql` — third deterministic pass (see below). Runs
   after 01..08.

10. `10-stale-episode-totals.sql` — clears the stale `anime.episodes` of airing
    anime (see below). It breaks the numeric order: **run it before 08** (after
    07), because 08 deletes episode slots above a stale total.

11. `11-episode-total-mismatches.sql` — hand-checked totals and episode rows
    (see below). **Run it before 07** (after 06 and the episode refill), because
    07 deletes valid episodes of the titles whose total is too low.

Later scripts are added in numeric order; run them in that order
(01 → 06, 11, 07, 10, 08, 09).

## Run

Always: backup first, audit before, reconcile, audit after, then diff.

```bash
# local docker stack (use the disposable copy DB first, then the real one)
DB=anidev_reconcile   # then: anidev
RUN="docker exec -i anidev-v2-postgres-30k psql -U anidev -d $DB"
$RUN -At -F, -f - < scripts/db/audit/audit.sql > audit-before.csv
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/01-vocabulary.sql 2>&1 | tee run-01.log
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/02-entities.sql 2>&1 | tee run-02.log
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/03-taxonomy.sql 2>&1 | tee run-03.log
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/04-music.sql 2>&1 | tee run-04.log
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/05-manual.sql 2>&1 | tee run-05.log
# 06 needs ingest.anime_mapping_reference (scraper: bun run mapping:load-reference)
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/06-kitsu-mapping.sql 2>&1 | tee run-06.log
# 11 and 07 run after the episode refill (scraper: ani.zip +
# episodes:fill-from-mal); 11 goes first: 07 deletes rows above a wrong total
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/11-episode-total-mismatches.sql 2>&1 | tee run-11.log
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/07-integrity-fixes.sql 2>&1 | tee run-07.log
# 10 runs before 08: 08 deletes episode slots above a stale total
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/10-stale-episode-totals.sql 2>&1 | tee run-10.log
# 08 runs after the ani.zip date refresh; then re-run 01-05 (taxonomy drift)
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/08-integrity-fixes-2.sql 2>&1 | tee run-08.log
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/09-integrity-fixes-3.sql 2>&1 | tee run-09.log
$RUN -At -F, -f - < scripts/db/audit/audit.sql > audit-after.csv
diff audit-before.csv audit-after.csv
```

Production (maintainer only, after the local run is accepted):

```bash
pg_dump -Fc "$DATABASE_URL" -f anidev-pre-reconcile.dump   # backup first
psql "$DATABASE_URL" -At -F, -f scripts/db/audit/audit.sql > audit-prod-before.csv
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/01-vocabulary.sql 2>&1 | tee run-01.log
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/02-entities.sql 2>&1 | tee run-02.log
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/03-taxonomy.sql 2>&1 | tee run-03.log
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/04-music.sql 2>&1 | tee run-04.log
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/05-manual.sql 2>&1 | tee run-05.log
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/06-kitsu-mapping.sql 2>&1 | tee run-06.log
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/11-episode-total-mismatches.sql 2>&1 | tee run-11.log
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/07-integrity-fixes.sql 2>&1 | tee run-07.log
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/10-stale-episode-totals.sql 2>&1 | tee run-10.log
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/08-integrity-fixes-2.sql 2>&1 | tee run-08.log
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/09-integrity-fixes-3.sql 2>&1 | tee run-09.log
# then re-run 01-05 (taxonomy drift)
psql "$DATABASE_URL" -At -F, -f scripts/db/audit/audit.sql > audit-prod-after.csv
diff audit-prod-before.csv audit-prod-after.csv
```

Expected diff for `01-vocabulary.sql`: `vocabulary` findings and
`*_pair_dupes`, `*_relation_case_dupes`, `*_self_relations` go to 0
(`manga_status_not_lowercase` keeps only fixture rows; `*_conflicting_types`
shrinks but stays: a pair may legitimately hold several relation types).
Relation types outside the canonical map (e.g. AniList `SOURCE`, `COMPILATION`,
`CONTAINS`) are left untouched and printed by the unmapped-types query.

## 02-entities.sql

Requires the `pg_trgm` extension (already created by the Drizzle migrations).
Every child table of `character` / `music` / `artist` cascades on delete, so
each merge copies the rows the survivor lacks first and only then deletes the
loser. The role of an existing survivor row wins over the synthetic one (S5).

- **Characters**: a synthetic row (`mal_id >= 1e9`) merges into the real row
  that shares its `anilist_id`. If several real rows share that id the group is
  skipped and counted (`SKIPPED (several real twins)`); it keeps appearing in
  the audit finding `character_synthetic_with_mal_twin` until the maintainer
  resolves it by hand.
- **Music**: exact (title, type) twins do not exist, so candidates are a
  synthetic and a real song of the same anime and same `music.type`, matched by
  `pg_trgm` similarity of the lowercased titles. Only high-confidence pairs
  merge: same `anime_music.sequence` and similarity >= 0.5, or similarity >=
  0.85 with exactly one candidate on each side. A synthetic song with several
  distinct targets is skipped. The script prints the similarity-band
  distribution of all candidates before merging. Everything else stays.
  `music_resolution.song_id` is a legacy external id (not `music.id`) and is not
  touched. `anime_music.sequence` of the survivor is never filled from the
  synthetic row (it would change the match on a second run).
- **Artists**: same non-null `mal_id` merge first (lowest id survives); then
  name-only groups (`lower(trim(name))`) merge when they hold at most one
  distinct `mal_id` (the row carrying it survives).
- **Synonyms**: rows equal (case/trim-insensitive) to the title or
  `title_english`, and per-title duplicates, are deleted for anime and manga.
- **Producers**: the script ends with a report query (ids, anime counts, other
  titles of every `Default`-title group). Nothing is merged: the maintainer
  decides per group.

Expected diff: `character_synthetic_with_mal_twin` drops to the skipped
multi-twin groups, `artist_*_dupes` and `anime_synonym_equals_title` go to 0,
`music_synthetic_with_mal_twin` stays 0 and `music_same_title_type_in_anime`
is unchanged (its groups are real-vs-real MAL duplicates, not twins).

## 04-music.sql

MAL songs are per-anime entries (each is linked to one anime), so two songs of
the same anime with the same `lower(trim(title))` and type are usually one
song scraped twice, the second pass holding the data the first lacks (e.g.
One Piece: ids 950-985 vs 994-1009). Rows merge only when provably compatible:
equal-or-missing sequence, episode sets where one contains the other (`eps 1-13`
= `1-13`), artist sets where one contains the other, and no two different
album/duration/release_date/lyrics. Only a whole clique merges (every member
compatible with every other and with no outsider); a row compatible with two
incompatible rows, cover versions with different artists, and reuse at a
different sequence or episode range are left alone. Songs linked to several
anime and fixtures are skipped. Sequences are never renumbered; NULL
sequence/episodes/columns of the survivor are filled. The survivor is the row
with the most data (artists, streams, media, versions, filled columns), lowest
id on ties. Streams/media/artists copy over (unique conflicts mean the same
row), versions move with `version` renumbered after the survivor's.
`music_resolution.song_id` is not `music.id` and is not touched.

Expected diff: `music_same_title_type_in_anime` 198 -> 96 and
`anime_music_sequence_collisions` 2,615 -> 2,550. The rest are legit: NULL
sequence groups (1,981, different songs of one anime), synthetic AniList songs
without a MAL twin, cover versions and reuse.

## 05-manual.sql

Applies only the rules approved in `odd/tasks/data-reconciliation.md` (L16);
the cases it leaves are listed by `scripts/db/audit/manual-cases.sql`. Same
copy-then-delete mechanics as 02 (children cascade). Prints one `NOTICE` per
rule step; a second run changes 0 rows.

1. 37 synthetic characters with several real twins merge into the candidate
   whose `mal_id` = the synthetic `anilist_id`, else the one with most
   anime+manga links, ties -> lowest id. The MAL-vs-MAL pair is not merged.
2. Synthetic song 1301485709 merges into 5408 (guarded by ids, type, titles
   and the shared anime 16005).
3. Same anime + title + type song groups with at most one sequenced song fold
   into one survivor (the sequenced song, else most data, lowest id) with the
   union of artists, streams, media, versions and anime links. The exact-twin
   groups merge per sequence; their NULL-sequence fragments fold only when the
   group has a single sequence, else they stay (8 rows). Groups with several
   distinct sequences are untouched. `music_resolution.song_id` is never
   touched.
4. `Other` relation rows are deleted when the pair also holds a specific type
   (anime and manga).
5. Pairs holding both Prequel and Sequel in one direction are oriented by
   date: `(a, b, 'Sequel')` means b is later than a (`aired_from` /
   `published_from`); the contradicting row is deleted. NULL or equal dates
   leave the pair untouched.

## 06-kitsu-mapping.sql

The scraper used to store the first title-search hit as `kitsu_id` / `tvdb_id`,
so unrelated anime share ids and carry each other's episodes. This script
re-keys the ids from the MAL-keyed staging table
`ingest.anime_mapping_reference` and drops the episodes the wrong ids brought.

**Prerequisite:** run the scraper loader first
(`bun run mapping:load-reference` in the scraper repo, against the same
database). The script aborts with a clear error when the table is missing or
empty. It creates `ingest.kitsu_repair_changed` (the change log) if missing.

- **kitsu_id**: anime in the reference take the reference value (may be NULL).
  Anime absent from it keep their id only when no other anime holds the same
  effective id (reference value for referenced anime, current value for absent
  ones); otherwise it becomes NULL.
- **tvdb_id**: the reference value when present; else kept only when the
  row's `kitsu_id` did not change, else NULL. A `tvdb_id` is never nulled just
  for being shared (seasons of one franchise share it).
- **Episodes**: anime whose `kitsu_id` changed away from a non-NULL value lose
  all `episode` rows (cascades to `episode_media`, `episode_source`,
  `episode_subtitle`, `watch_progress`); `anime_media` rows with
  `source = 'tvdb'` go when the `tvdb_id` changed away from a non-NULL value.
  Only the rows changed in the current run are used, so re-running (or running
  after the refill) never deletes again. Refill with the scraper (S6).
- **Watch progress guard**: if any `watch_progress` row would cascade away the
  script aborts. Accept the loss explicitly with a session setting, e.g.
  `PGOPTIONS='-c anidev.allow_progress_loss=on' psql ...` (or
  `docker exec -e PGOPTIONS=... -i ... psql`). Production: leave it unset first
  and read the count.
- Prints `NOTICE` counts for ids changed / nulled / replaced and per-table
  delete counts; a second run reports 0 changes. Every changed anime id is
  logged in `ingest.kitsu_repair_changed` (first `old_*` values are kept).

Expected audit diff: shared unrelated `kitsu_id` groups -> ~0, `episode.number > anime.episodes`
and unrelated pairs sharing episode titles drop; remaining shared `tvdb_id` only
within a franchise.

## 07-integrity-fixes.sql

Deterministic fixes (spec S8). Run it after 06 **and after the episode
refill**, because it deletes episodes beyond `anime.episodes`.

- **(a) dates**: `aired_to < aired_from` by at most 31 days (month-precision
  data) -> `aired_to = aired_from`. Larger gaps are only reported.
- **(b) year**: `year` differing from the year of `aired_from` (UTC) by more
  than 1 -> `year` is set from `aired_from`.
- **(c) excess episodes**: `episode.number > anime.episodes` on anime with
  status `Finished Airing` and `episodes > 0` (movies with `episodes = 1`
  included) are deleted; `episode_media` cascades. Rows referenced by
  `watch_progress`, `episode_source` or `episode_subtitle` are skipped and
  counted (`SKIPPED (referenced)`), never deleted.
- **Report only**: remaining `aired_to < aired_from` gaps > 31 days, movies
  still holding more than one episode, excess episodes left by the skip rule.

Prints `NOTICE` counts per step; a second run changes 0 rows.

## 08-integrity-fixes-2.sql

Deterministic fixes, second pass (spec S9). Run it after 07 and **after the
ani.zip date refresh** (rule (d) compares episode dates with the anime range;
before the refresh the real dates are not in yet). Re-run 01–05 afterwards.

- **(a) titles**: `Complete Movie`, `Untitled`, `TBA`, `OVA`, `OAD`, `#NN`,
  `Act N` and empty/blank episode titles -> `Episode NN`
  (`'Episode ' || lpad(number, 2, '0')`, the scraper's placeholder shape).
- **(c) anime dates**: `aired_to < aired_from` with `aired_to` on Jan 1 (UTC,
  the year-only artefact) -> `aired_to = aired_from`; any other inversion ->
  `aired_to = NULL`.
- **(d) episode dates**: `episode.aired` more than 31 days outside
  `[aired_from, aired_to]` -> NULL. A NULL bound is skipped; a Jan 1 end date
  counts as the end of that year; a multi-episode anime with
  `aired_to = aired_from` has no upper bound (its end is unknown).
- **(b) empty slots** (runs after (d), which can undate a row): undated rows
  with a placeholder/empty title numbered above `anime.episodes` (> 0) on
  non-finished anime are deleted; rows referenced by `watch_progress`,
  `episode_source` or `episode_subtitle` are skipped and counted.
- **(e) relations**: the missing inverse is inserted for Sequel/Prequel and
  Parent Story/Side Story when the target holds no relation at all to the
  source.
- **(f) Narrator**: AniList id 36309 (shared by every "Narrator" character) is
  cleared from `character.anilist_id` and `character_external.anilist_id`.
- **(g) rating**: anime with the Hentai genre and a rating other than
  `Rx - Hentai` (NULL included) -> `Rx - Hentai`.
- **(h) merges**: producer Hobby Japan 928 -> 547 (children copied first); 5
  Nintama Rantarou (anime 1199) duplicate endings merge into the 1000076xxx
  song (listed by id, guarded by anime, type and equal episode range; the
  artist sets are unioned). The "Second Generation" pair (1000076897 /
  1300346536) is left alone.
- **Report only**: real MAL character duplicate pairs (same AniList id other
  than 36309 + same name token-set) are counted, never merged (manual).

Prints `NOTICE` counts per step; a second run changes 0 rows.

## 09-integrity-fixes-3.sql

Deterministic fixes, third pass (spec S12). Run it after 08 (08's rule (d)
removes wrong episode dates that would otherwise inflate (f)). Run order is
01 -> 09.

- **(a) numbered titles**: `Special N`, `Chapter N`, `Part N`, `Volume N`,
  quoted `"Episode N"` and pinyin ordinals (`Di Yi Ji`) -> `Episode NN`
  (08's placeholder shape).
- **(b) single-episode anime**: `anime.episodes = 1` or exactly one episode
  row, whose only episode title is a placeholder or `Complete Movie` -> the
  anime title.
- **(c) copied titles**: unrelated anime (no `anime_relation` either way)
  sharing >= 3 identical real titles (not generic, > 8 chars) at the same
  episode number: the later `aired_from` side is reset to `Episode NN`, unless
  that side has a completed `malEpisodeTitles` task (then the other side is
  reset). Both completed, or a NULL/equal `aired_from` -> reported only.
- **(d) AniList id on MAL characters**: for characters sharing an `anilist_id`
  (not 36309), the row whose `mal_id` equals it keeps it; the other rows get
  `anilist_id = NULL`. Groups without exactly one such row, or where a
  non-owner row is confirmed by `character_external`, are reported. Real
  characters are never merged.
- **(e) synthetic songs**: ids >= 1e9 whose normalised title (parentheticals
  and `～…～` removed, macrons folded, `ou`/`oo`/`wo` -> `o`, lowercase, no
  whitespace) equals exactly one real song of the same anime and type merge
  into it (same merge block as 04/05/08).
- **(f) aired_to**: finished anime with `aired_to = aired_from` or on day 1 of
  a month, while dated episodes run past it by > 31 days ->
  `aired_to` = latest episode date.

Prints `NOTICE` counts per step; a second run changes 0 rows.

## 10-stale-episode-totals.sql

Some airing anime store an `anime.episodes` below an episode number that already
has an air date, so `/calendar` printed e.g. "Episode 12 of 12" before episode
12 aired. The script sets `episodes = NULL` (unknown) for `Currently Airing`
anime with no `aired_to` whose highest dated episode is above the total, plus id
59204, whose `aired_to` is wrong too. The highest dated number is not used as
the total: it is only the schedule known so far. 63098 (Psyren) keeps its total
of 10, which AniList confirms. Other contradicted rows (finished, not yet aired)
are only reported. No `episode` row and no `aired_to` is changed.

**Run it before 08.** 07 (c) deletes episodes above `anime.episodes` only on
`Finished Airing` anime, so it does not reach these rows. 08 (b) does: on
non-finished anime it deletes undated placeholder episodes numbered above
`anime.episodes`, which on a stale total are real upcoming slots. With the total
set to NULL, 08 (b) skips them. 59204 keeps its wrong `aired_to`, so 08 (d)
would still clear its episode dates that fall more than 31 days after it.

A scrape can write a stale total again; the script is safe to re-run.

## 11-episode-total-mismatches.sql

Titles whose `anime.episodes` and `episode` rows disagreed, checked one by one.
The values of (a), (b) and (c) come from AniList as of 2026-12-27; the lists are
explicit and are not a rule.

- **(a)** 20 titles whose stored total was wrong: set to AniList's total, only
  when the title holds exactly that many episode rows.
- **(b)** 4 unaired titles with a placeholder total of 1: set to NULL.
- **(c)** 5 titles with a correct total and wrong rows above it (placeholders,
  duplicates, a sequel film): the rows are deleted.
- **(d)** 54440 carries the rows of the 2025 shorts (59369): all deleted when
  the air dates of its rows 1-6 are all found on 59369.

(c) and (d) skip and report rows referenced by `watch_progress`,
`episode_source` or `episode_subtitle`; `episode_media` cascades. 2912, 9522,
28979, 35198, 36784 and 59420 are left for a manual look.

**Run it before 07 and 08.** 07 (c) deletes rows above the total on finished
anime, which for (a) are valid episodes while the total is too low. 08 (b) does
the same with undated placeholders on unaired anime, which covers (a) 61035 and
(b). If 07 or 08 already ran on a database, the (a) guard skips the titles that
lost rows.

A scrape can recreate the deleted rows or a wrong total; the script is safe to
re-run.
