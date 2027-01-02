# Novels: own catalog and schema

Novels leave the `manga` table and get a catalog of their own, with works that
MyAnimeList does not list. The unit of a novel is the volume; chapters are an
optional detail of a volume. Status: **proposal, deferred by the owner on
2027-01-02. No code or table exists, and production stays as it is.**

## Specs

- **S1** — Owner (verbatim): "pienso que las novelas nos estan dando mucho
  problema, lo correcto seria separalas de los mangas y buscar otra estrategia
  para los metadatos y listar los capitulos".
- **S2** — Owner (verbatim): "yo decia de no solo usar las novelas que tenemos
  en my anime list ampliar el catalogo ya que vamos a hacer la separacion, asi
  que deberiamos hacer un esquema propio de novelas".
- **S3** — Owner (verbatim): "osea el formato si es light novel o web novel debe
  coincidir con los capitulos".

- **S4** — Owner (verbatim), on which works enter: "topdo pero documenta el
  cambio y haz la propueta produccion se queda asi esto lo haremos en otro
  momento". Read as: light novels and web novels both enter; this document is
  the delivery; nothing is built or deployed now.

## Problem

Novels were fitted into the model of a comic, where the chapter is the unit,
is numbered from 1 to the end and is published on its own. None of that holds
for a book:

- Chapters start again in every volume, hence `volume * 10000 + chapter`.
- The contents of a book are rarely public data, so 82 % of the pages would
  look empty although the volumes are known for 81 % of the works.
- The web version is another text with other chapters, and it kept being mixed
  with the printed one.
- The key is the MyAnimeList id, so a work it does not list cannot exist.

## Measured (2027-01-02, local database)

| Fact | Value |
| --- | --- |
| Novels in `manga` | 11,296 of 87,269 works |
| With chapters of their books | 1,999 (18 %) |
| With a number of volumes | 9,195 (81 %) |
| With a record per volume | 0 |
| With something readable | 13 |
| Reading progress rows | 2 |
| Links to characters / other works | 33,016 / 7,072 |

Catalogs that could feed it:

| Source | Novels | Gives | Terms |
| --- | --- | --- | --- |
| RanobeDB | 23,448 series, 56,332 volumes, 118,428 editions | titles, dates per language, cover (240 px wide), ISBN, pages, publisher, staff, tags, relations | data ODbL/DbCL (attribution, share alike); API 60 requests/min and non-commercial; daily public dump |
| Kitsu | 15,199 | series only | not reviewed |
| MangaUpdates | 5,146 | series only | not reviewed |
| Linovelib | 5,656 | chapters per volume | read already for chapter numbers |
| Syosetu | 1,291,666 web novels | web chapters | would need a popularity floor |

RanobeDB rarely states our id (0 of 26 sampled series), so the match is by
original title and start date. The size of the overlap is in the Log.

## Proposed schema

Ids are ours (`serial`), never those of a source.

- `novel` — `id`, `format` (`light_novel`, `web_novel`, `novel`), titles,
  original language, status, start and end, synopsis, `volume_count`, score and
  members (when MyAnimeList has it), `is_adult` (same triggers as `manga`).
- `novel_external_id` — (`source`, `external_id`) unique → `novel_id`. Sources:
  `mal`, `ranobedb`, `anilist`, `bangumi`, `syosetu`, `linovelib`. Joins one
  work known by several catalogs.
- `novel_title` — title, language, `is_official`; replaces the synonyms.
- `novel_volume` — `novel_id`, `position`, `label` (`1`, `8.5`, `SS`), title,
  cover, first release. Unique on (`novel_id`, `position`).
- `novel_edition` — one release of a volume: language, format, date, ISBN-13,
  pages, publisher.
- `novel_chapter` — `volume_id` (null only in a `web_novel`), `number`, title.
  Ends the `volume * 10000 + chapter` encoding.
- `novel_chapter_source` — where a chapter can be read, by language.
- `novel_progress` — user, novel, volume, chapter (optional), position.
- `novel_staff`, `novel_character`, `novel_genre`, `novel_theme`,
  `novel_publisher` — same people, characters and taxonomy tables as today.
- `novel_relation` (novel ↔ novel) and `novel_adaptation` (novel ↔ manga or
  anime), which replace the rows of `manga_relation` that touch a novel.

A light novel and its web version are two works, joined in `novel_relation`:
that makes S3 a property of the schema and not a filter.

## Rules

- `/novel/:id/:slug`; `/manga/:malId` of a novel redirects to it.
- The page lists volumes 1..N; a volume opens its chapters when they are known.
- A volume without a record (only the total is known) is shown by number.
- The parental floor holds: no work enters the public catalog without its
  adult flag.
- The novels stay in `manga` until every reader uses the new tables; they are
  removed in a later release, after a backup, so a rollback keeps working.

## Web novels

They enter as works of `format = 'web_novel'`, never as chapters of the book:

1. First, the web version of each light novel in the catalog: RanobeDB states
   its address (`web_novel`) for some, and the Syosetu match already written
   finds others (774 light novels matched one in the local run).
2. Then the most read of Syosetu, above a floor of points to be measured. It
   lists 1,291,666 works; importing them all would bury the rest.
3. Chinese and Korean web novels (*Lord of Mysteries*) already come from
   MyAnimeList with type `novel`; each one is reviewed in T2 to choose between
   `novel` and `web_novel`.

## Rollout and way back

| Phase | Tasks | Visible change | Way back |
| --- | --- | --- | --- |
| 1. Tables and copy | T1, T2 | none | drop the new tables |
| 2. Pages | T3, T4 | `/novel`, redirects | deploy the previous image: `manga` still has the novels |
| 3. Wider catalog | T5, T6 | new works, volume records | delete the rows of that source |
| 4. Web novels | T8 | new works | same |
| 5. Cleanup | T7 | none | restore the backup |

The redirects are temporary (302) until phase 5: browsers keep a permanent one,
and it would outlive a rollback.

Every phase is tried in the local database first. Production needs a backup,
the migration applied by hand and the approval of the owner in each phase.

## Risks

- **Two truths while both exist.** Between phases 1 and 5 the scraper still
  updates the novels in `manga`. T2 is repeatable and runs again before phase 2.
- **Duplicates.** Title and start date join 3,715 works with confidence; 777
  more share only the title and up to 6,804 may hide under another one. A new
  work that resembles one of ours waits for review instead of being added.
- **Adult works.** RanobeDB has them. The flag must come from its tags and be
  checked before a work is public.
- **License.** ODbL/DbCL asks for visible attribution and for derived
  databases to be shared under the same terms. Covers and blurbs belong to
  their publishers. Review both before phase 3.
- **Size.** 118 files outside the manga domain import it or its tables.

## Tasks


- T1 (S2) — Schema and migration; empty tables, nothing reads them.
- T2 (S2) — Copy the 11,296 novels with their relations and the 139,238
  chapters, decoding the volume. Repeatable; checks counts on both sides.
- T3 (S1) — `novel` domain and `/novel` pages: detail, volumes, chapters.
- T4 (S1) — Listing, search, home, sitemap, lists and progress; redirects.
- T5 (S2) — Scraper: import RanobeDB, match with our novels, add the new ones.
- T6 (S1) — Chapters from the sources already written, now under a volume.
- T7 — Remove the novels from `manga` (separate release, with approval).
- T8 (S4) — Web novels: versions of our light novels, then the most read.

## Decisions

- D1 — Closed by S4: light novels and web novels.
- D2 — Open. The RanobeDB dump or its API. Recommended: the dump
  (`/database-dumps`), one file a day with no load on their server. The API is
  limited to 60 requests/min and non-commercial use.
- D3 — Open. The uncommitted work of `fix/novel-chapter-list` (app) and
  `fix/novel-chapter-metadata` (scraper). The chapter sources are reused in T6;
  the page changes are replaced by T3.

## Where it stops

- **Production:** untouched by all the work on novel chapters. The cleanup
  (`scripts/cleanup-novel-data.sql`) was not run and the step
  `manga:novel-chapters` is not scheduled.
- **Code:** in the two branches above, uncommitted. Their tests and types pass;
  the build of the app, its full suite and the E2E were not run at the end.
- **Data:** 139,238 chapters of 1,999 novels, only in the local database. They
  can be extracted again in about two hours.
- **To resume:** answer D2 and D3, then start with T1.

## Log

- **L1** — Requests of the owner: S1 to S3, in that order of S1, S2 (S3 earlier).
- **L2** — Listing chapters as the unit failed: 82 % of the novels have none in
  any open source, and 5,927 of those 9,297 are books of one volume.
- **L3** — Overlap measured on the full RanobeDB series list (23,448): 4,492 of
  our novels share a title with a series, 3,715 of them also the start (45
  days); 722 of our 1,000 most popular. Where both state the volumes, 2,073 of
  2,216 agree. 2,887 of the 9,297 novels without chapters would get records per
  volume. Unmatched series: 18,963, an upper bound of the new works, since up
  to 6,804 of ours may be among them under another title (the Monogatari and
  Haruhi series are split differently). The catalog would end between about
  23,500 and 30,300 novels.
- **L4** — The owner accepted the proposal with both formats and deferred it.
