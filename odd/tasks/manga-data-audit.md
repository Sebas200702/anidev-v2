# Manga chapter and metadata audit (2026-12-16)

The audit itself changed no data; the repair is at the end. Metadata comes from the local copy of production; chapters and pages were
read live through proxies with the scraper's own provider code.

Sample: 30 works drawn with a fixed seed (10 random, 10 popular, 10 with under 1,500 members), limited to
works with at least one odd chapter number. First, last and one odd chapter of each, in every source and
language: 87 chapters, 280 source/language copies, 3,708 pages compared by image matching. A second round
checked 9 more well-known works with odd numbers, and two middle chapters of 18 works for numbering drift.

## Content

- Right work: 30 of 30.
- All copies of the chapter agree: 72 of 87. In 14 of the other 15, the odd one out is NovelCool without images.
  The last one is MangaLivre (below).

## Metadata defects

| #   | Defect                                                                          | Size                                                         | Cause                                                                       |
| --- | ------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------- |
| M1  | Phantom split chapters (1.1, 1.2, 1.3) with nothing to read                     | 27,349 rows; 26,102 from Manga UP!                           | MangaDex `/aggregate` also lists links to paid sites                        |
| M2  | Missing titles and dates                                                        | 18,926 titles for 708,333 MangaDex rows                      | `fetchFeed` sends `includeExternalUrl=1`, which returns only external links |
| M3  | Date `1111-11-11`                                                               | 10,415 rows in 1,116 works; 374 works in `latest_chapter_at` | MangaUpdates placeholder; the merge keeps the earliest date                 |
| M4  | A year stored as a chapter number (Black Bird 2019, Nichijou 2015, Suzuka 2005) | 15 works with a jump over 1,000                              | MangaUpdates release label                                                  |
| M5  | Two works sharing one MangaUpdates id                                           | 48 ids                                                       | Crosswalk                                                                   |

Not every 0.x is wrong: Berserk 0.01-0.16 is the real prologue.

## Source defects

| #   | Source      | Defect                                                                                                                                                                                |
| --- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | NovelCool   | 20 of 51 sampled copies have no images: hosts `wpimg` and `wimg.movietop.cc` answer 502 (15), or no page list (5)                                                                     |
| S2  | MangaLivre  | Numbers extras in sequence. Akame ga Kill! 1 is "Extra 2", 79 is 75, 80 is 76, 82 is the final chapter (78)                                                                           |
| S3  | ManhwaWeb   | One Punch-Man 120 and 219 are other chapters; the Berserk prologue is shifted by one; announcements stored as chapters (The Breaker 203.5)                                            |
| S4  | InManga     | Berserk 1 and 2 are the prologue (0.01 and 0.02)                                                                                                                                      |
| S5  | WeebCentral | Content is right, but 420 chapters are dropped for their label: `Episode N` (Kimi ni Todoke, all 127), `Mag Version N` (One Punch-Man), `Prologue N` (Berserk), `Volume N` (Devilman) |
| S6  | MangaPill   | Never returns chapters (0 of 23 works): the page now puts `class` before `href` and the parser misses it                                                                              |
| S7  | MangaKatana | Never matches a work (0 of 39) although its search returns results                                                                                                                    |
| S8  | MangaDex    | The list stops at 4,000 rows over all languages: Tomo-chan has 986 readable chapters and about 405 are listed                                                                         |

The same extra also gets different numbers: Akame 23.5 is 23.1 on InManga and 23.05 on NovelCool.

## Scan promotion pages

A promotion page repeats in other chapters of the same source and language; a story page does not.

Rule: near-identical image, same work, source and language, in chapters with a different whole number, within
the first or last 4 pages. On the sample it finds 28 groups in 54 of 260 copies and hides no story page
(checked by eye). Some are repeated covers, and one is an "OWARI" card.

- The whole-number condition matters: split chapters (1 and 1.2) repeat real story pages.
- Limit: it needs at least two chapters of the same source, so a page used only once is not detected.

## Repair (2026-12-16)

M1-M4 are fixed in the scraper (anime-scraper-v2 PR 42), which also found that MangaUpdates answers with the
releases of the whole site for a series missing from its index: 8 unrelated works shared the same 424 chapters.
M5 and every source defect (S1-S8) are still open.

The local catalog was repaired in full (39,431 works, no failures, 30 tasks in flight):

|                     | Before    | After     |
| ------------------- | --------- | --------- |
| Chapters            | 1,095,049 | 1,065,215 |
| Decimals            | 93,580    | 66,362    |
| English titles      | 18,926    | 313,279   |
| Placeholder dates   | 10,415    | 0         |
| Works with chapters | 39,431    | 39,376    |

Production loads it with the file from `scripts/db/export-manga-metadata.sh`, after the scraper is deployed.
Tested on a copy holding the previous backfill: the chapters end identical to local, a second load changes no
chapter, and a row refreshed after the export is kept.
