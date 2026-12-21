# Image hash layer: calibration (S13 / T14)

Measured on 2026-12-15 against the local Docker PostgreSQL only. The
`anime_media_hash` index was **partial** while measuring (the backfill was
still running), so every number below is provisional and the run must be
repeated after the full backfill (see Limitations).

Code: `scripts/image-hash-calibration.ts` (+ `scripts/image-hash-calibration/`).
Raw outputs (`results.json`, `postprocess.json`, downloaded images) were kept in
a scratch directory outside the repo.

## Method

- **Decision path**: every query goes through the real `hashStep`
  (`services/image-search/hash-step.ts`) with the real
  `imageHashRepository` (`findBySha256`, `findBySrc`, `findNearest`) and the
  provisional thresholds (pHash <= 8, dHash <= 10, one anime per in-range row,
  limit 10). Only `computeImageHashes` (pre-computed once per image, so the
  step and the sweep see the same hashes) and the anime hydration (reduced to
  the bare `malId`) are stubbed.
- **Sweep**: for each query the script also stores the rows
  `findNearest` returns for pHash <= 14 (limit 10, the production query);
  thresholds <= 14 are then replayed offline with the exact `pickPerceptual`
  rule. At 8/10 the offline replay and the live `hashStep` agree.
- **Positives**: 345 random `status = 'ok'` rows (344 downloaded) taken from
  the index at sampling time, original `src` re-downloaded (concurrency 16,
  15 s timeout), 15 variants each = 5 160 queries. Media mix: poster 185,
  banner 99, background 15, clearart 15, clearlogo 15, icon 15 (the index held
  almost no backgrounds/icons, so those types are over-represented relative
  to the catalog).
- **Negatives**: (a) `neg-episode`: 150 episode thumbnails (`episode_media`)
  of anime that already have rows in the index (same franchise, different
  frames: the hard case); (b) `neg-other`: 150 `anime_media` images of anime
  with no indexed row, with ids ahead of the backfill cursor. The backfill
  outran the margin: **60 of the 150 had their own row indexed before the run
  ended and were discarded** (self hits), leaving 90. Total negatives: 240.
  Download failures: 1 positive, 0 negatives.
- **Variants**: identical bytes, JPEG q50, resize 50 %, resize 200 %, PNG,
  brightness +15 %, contrast +20 %, text watermark in the bottom-right
  corner (font size ~ sqrt(5 % of area)/6), subtitle line (font 7 % of height,
  white with black outline, bottom band), solid 5 % border (grey), centre
  crop 95/90/80 %, horizontal flip, 16:9 black letterbox.
- **Index size**: 52 988 ok rows at start, 67 976 when positives were sampled
  and the step latency was measured, 88 962 when the query phase ended
  (target 513 213, so 10-17 %). Today the table holds more; none of those
  numbers are the full-size result.
- Machine: the backfill kept running during every measurement (CPU and
  Postgres shared with it), so all latencies are "loaded dev box" numbers.

## 0. Re-run on the full index (T14, 523 823 hashed rows)

Re-run after T15 (query hashes with a border-trimmed variant, low-information
flag) and T16 (learned memory). The script now builds the step with
`defaultHashDeps` (production deps) and aborts non-zero when more than 2 % of
queries or step collaborator calls fail (0 of 5 310 failed). Adult anime are
excluded from every sample (positives, other-negatives and, since this run,
episode negatives). Sections 1-4 below are the earlier partial-index run
(L18) and are kept for comparison.

**Download cache bug fixed.** Sample files were named by position, so a re-run
in the same directory silently queried stale images of other anime. They are
now named by the SHA-1 of the source URL.

Positives (n = 344 per variant), thresholds 8 / 10:

| Variant        | Hit % | Wrong % | Fall-through % | Core types only (poster, banner, background) hit % |
| -------------- | ----- | ------- | -------------- | -------------------------------------------------- |
| identical      | 50.6  | 5.8     | 43.6           | 57.2                                               |
| PNG            | 43.0  | 0       | 57.0           | 49.5                                               |
| JPEG q50       | 43.3  | 0       | 56.7           | 49.8                                               |
| resize 50 %    | 43.0  | 0       | 57.0           | 49.5                                               |
| watermark 5 %  | 41.9  | 0       | 58.1           | 48.2                                               |
| subtitle band  | 42.7  | 0       | 57.3           | 49.2                                               |
| crop 95 %      | 36.3  | 0.3     | 63.4           | 41.8                                               |
| crop 90 %      | 10.5  | 0.3     | 89.2           | 12.0                                               |
| crop 80 %      | 0     | 0       | 100            | 0                                                  |
| letterbox 16:9 | 21.5  | 0.3     | 78.2           | 24.7                                               |
| border 5 %     | 40.1  | 0       | 59.9           | 46.2                                               |
| flip           | 0     | 0       | 100            | 0                                                  |

- **Border 5 %: 6.1 % -> 40.1 %** (46.2 % core): the trimmed variant works.
- Hit rate fell against section 1 because the full index holds the same
  artwork under several anime entries (shared TVDB/TMDB/MAL images). For core
  types, 114 of 299 identical queries and about 148 of 299 per transform fall
  through because pHash <= 8 / dHash <= 10 returns two or more distinct anime
  (the "one anime" rule). Few have no row at all (0-7), except crop >= 90 %,
  letterbox, border and flip. This is the rule working, not a regression.
- Hit by media type (all variants): poster 37.1 %, banner 42.4 %, background
  29.0 %, icon 0.4 %, clearart 0.9 %, clearlogo 0 % (excluded by design).
- Wrong anime on positives: 23 of 5 160 (14 on identical bytes, mostly SHA-256
  matches of an image shared by sibling entries, e.g. 10740 -> 14093 on two
  TVDB posters; 21881 -> 11757 clear art).
- Negatives, 150 episode thumbnails of indexed anime: 0 false positives
  (was 0); nearest indexed pHash median 14, 7 with no row within 14.
  **Other-anime negatives: 0 samples**: the backfill is complete, so no
  non-adult, un-hashed catalog image exists any more (previous run: 90).
- Sweep over all variants: 8/10 -> 30.5 % hit, 0.23 % wrong, 0 false
  positives; 10/12 -> 31.8 % / 0.35 % / 0; 10/64 -> 1.84 % wrong, 2 FPs;
  12/64 -> 5.7 % wrong, 32 FPs. 8/10 stays.
- Latency (index 513k bench table, scan = `findNearest`): cold p50 25.9 /
  p95 40.5 ms; warm p50 28.7 / p95 31.1 ms. Real `hashStep` on 50 images
  (sequential): p50 28.2, p95 75.3, max 172.8 ms.

## 1. Positives (real `hashStep`, thresholds 8/10)

n = 344 images per variant. Distances are the Hamming distance between the
variant hash and the stored hash of the true row (median).

| Variant          | Hit % | Wrong anime % | Fall-through % | Median pHash / dHash |
| ---------------- | ----- | ------------- | -------------- | -------------------- |
| identical bytes  | 98.8  | 0             | 1.2            | 0 / 0                |
| JPEG q50         | 84.3  | 0.3           | 15.4           | 0 / 1                |
| resize 50 %      | 83.1  | 0             | 16.9           | 0 / 3                |
| resize 200 %     | 84.3  | 0.3           | 15.4           | 0 / 2                |
| PNG              | 95.6  | 0             | 4.4            | 0 / 2                |
| brightness +15 % | 82.8  | 0.3           | 16.9           | 2 / 2                |
| contrast +20 %   | 84.3  | 0.3           | 15.4           | 2 / 2                |
| watermark 5 %    | 82.3  | 0             | 17.7           | 2 / 1                |
| subtitle band    | 79.4  | 0             | 20.6           | 4 / 2                |
| border 5 %       | 6.1   | 0.3           | 93.6           | 14 / 13              |
| crop 95 %        | 70.1  | 0.6           | 29.4           | 6 / 6                |
| crop 90 %        | 18.9  | 0.9           | 80.2           | 12 / 11              |
| crop 80 %        | 0     | 0             | 100            | 20 / 20              |
| horizontal flip  | 0     | 0.3           | 99.7           | 32 / 28              |
| letterbox 16:9   | 25.6  | 0.3           | 74.1           | 22 / 25              |

Of the identical-byte queries, 307 / 344 (89.2 %) were `exact_match` (SHA-256);
the other 37 re-downloaded bytes differ from the bytes hashed by the backfill
and were rescued by `perceptual_match` (distance 0). Cause not investigated.
Of the identical-byte queries, 4 fell through (3 TMDB PNG images, 1 TVDB poster).

The fall-through column is dominated by media type, not by the transform.
Hit % over the 8 non-identical "core" variants (JPEG, resize x2, PNG,
brightness, contrast, watermark, subtitle):

| Media type | Queries | Hit % |
| ---------- | ------- | ----- |
| background | 120     | 100   |
| banner     | 792     | 98.6  |
| poster     | 1 480   | 93.0  |
| icon       | 120     | 18.3  |
| clearart   | 120     | 12.5  |
| clearlogo  | 120     | 10.0  |

Icons, clear art and clear logos (transparent PNGs flattened onto white by the
preprocessing, little image information) almost never match. They are also not
realistic user queries; they are 9.6 % of `anime_media` rows
(clearart 9 983 + clearlogo 39 583 + icon 943 = 50 509 of 524 304).

## 2. Negatives (real `hashStep`, thresholds 8/10)

| Group                              | n   | Hits (false positives) | Of which right anime | Nearest indexed pHash <= 8 | <= 10 | <= 12 | <= 14 |
| ---------------------------------- | --- | ---------------------- | -------------------- | -------------------------- | ----- | ----- | ----- |
| episode thumbnails, same franchise | 150 | 0                      | 0                    | 0                          | 2     | 24    | 122   |
| other anime, un-hashed             | 90  | 9                      | 3                    | not tabulated              |       |       |       |

Episode thumbnails (the hard case) produced **no** hit at 8/10 and their
nearest indexed image is never closer than pHash 10 (2 of 150), 12 (24) and 14
(122); pHash <= 8 leaves a 2-bit margin.

### False positives (all 9 `neg-other` hits)

| Query image                                                    | Hit image (index)                                      | pHash / dHash | Byte-identical | Verdict                                                |
| -------------------------------------------------------------- | ------------------------------------------------------ | ------------- | -------------- | ------------------------------------------------------ |
| tvdb `posters/83303-1.jpg` (anime 62006)                       | kitsu `poster_images/312/original.jpg` (anime 345)     | 4 / 4         | no             | inspected: same artwork, different colour grade        |
| tvdb `posters/83303-3.jpg` (anime 62006)                       | MAL `images/anime/5/80117l.webp` (anime 345)           | 2 / 6         | no             | not inspected                                          |
| tvdb `posters/83303-3.jpg` (anime 57017)                       | same as above                                          | 2 / 6         | no             | not inspected                                          |
| tvdb `posters/79658-1.jpg` (anime 45622)                       | MAL `images/anime/1698/139204l.jpg` (anime 959)        | 0 / 0         | no             | inspected: same artwork, MAL copy has extra title text |
| tvdb `series/80583/posters/65f8a9e32225f.jpg` (anime 43954)    | kitsu `poster_images/497/original.jpg` (anime 538)     | 2 / 3         | no             | inspected: same artwork                                |
| tvdb `series/351487/posters/62e00fb105b7f.jpg` (anime 36040)   | MAL `images/anime/1473/129466l.jpg` (anime 52273)      | 8 / 7         | no             | inspected: same artwork, different caption text        |
| tvdb `movies/167073/posters/oVw7XU...jpg` (anime 45012)        | MAL `images/anime/1733/128349l.jpg` (same anime 45012) | 4 / 2         | no             | right anime via another host (not inspected)           |
| tmdb `original/vad4joOd5zq0D4u4LjybVq45iCO.jpg` (anime 38915)  | MAL `images/anime/1808/116867l.webp` (same anime)      | 2 / 8         | no             | right anime via another host (not inspected)           |
| tvdb `v4/movie/373457/posters/6987bd94ecee1.jpg` (anime 63739) | MAL `images/anime/1484/156122l.jpg` (same anime)       | 2 / 1         | no             | right anime via another host (not inspected)           |

Every inspected false positive is the **same artwork listed under another
catalog entry** (re-hosted or lightly edited), not a visually different image
that collided. The one wrong-anime pair not inspected (`83303-3`, queried under two
anime) sits at 2 / 6. None is byte-identical (SHA-256 differs).
Because the index was partial, these hits exist only where just one of the
sibling entries was indexed; with both indexed the "one anime" rule makes the
step fall through (see Limitations).

### Wrong-anime hits among the positives (12 of 5 160 at 8/10)

| Variant                                                                 | Query (true anime)                                         | Hit                                                    | pHash / dHash | Verdict                                                                                                           |
| ----------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------ | ------------- | ----------------------------------------------------------------------------------------------------------------- |
| letterbox                                                               | kitsu `poster_images/11601/original.jpg` (31676)           | MAL `1906/121060l.jpg` (51095)                         | 4 / 5         | inspected: two near-black banners ("PERSONA 2" logo vs "AEON"). **Real wrong answer**: low-information dark image |
| crop 95 %                                                               | anilist `cover/large/nx101036-XhEmZnLx9JHE.jpg` (37245)    | kitsu `poster_images/40564/original.jpg` (37247)       | 4 / 9         | inspected: same artwork, adjacent entries                                                                         |
| crop 90 %                                                               | MAL `1040/155109l.jpg` (63368)                             | tvdb `series/295068/posters/6976510199859.jpg` (30694) | 6 / 7         | not inspected                                                                                                     |
| crop 90 %                                                               | MAL `1176/153626l.jpg` (59708)                             | tvdb `series/329822/posters/6938d589076a7.jpg` (35507) | 6 / 7         | not inspected                                                                                                     |
| border 5 %                                                              | anilist `cover/medium/3023.jpg` (3023)                     | MAL `2/27652l.jpg` (10000)                             | 8 / 6         | not inspected                                                                                                     |
| 7 variants (JPEG, resize 200 %, brightness, contrast, crop 95/90, flip) | tvdb `series/294002/icons/605ff054971f8.png` (29803, icon) | posters of anime 22535 / 13601 / 63392                 | 8 / 6-10      | icon, not inspected; same source image for all 7                                                                  |

Low-information images (near-black banners, icons) are the one failure mode
that is a different image, not a duplicate.

## 3. Threshold sweep

All 5 160 positive queries + 240 negatives. "Hit" counts `exact_match` on
identical bytes plus perceptual hits on the true anime. FP = negative images
that resolve to any anime (right-anime-by-another-image in parentheses).
dHash column `=p+2` or unconstrained (64).

| pHash <= | dHash  | Hit %  | Wrong % | Fall-through % | FP (right anime) |
| -------- | ------ | ------ | ------- | -------------- | ---------------- |
| 4        | 6      | 51     | 0.1     | 48.6           | 7 (2)            |
| 5        | 7      | 52     | 0.1     | 48.0           | 7 (2)            |
| 6        | 8      | 56     | 0.1     | 44.1           | 8 (3)            |
| 7        | 9      | 56     | 0.1     | 43.4           | 8 (3)            |
| **8**    | **10** | **60** | **0.2** | **40.1**       | **9 (3)**        |
| 9        | 11     | 60     | 0.2     | 39.6           | 9 (3)            |
| 10       | 12     | 62     | 0.2     | 37.6           | 11 (3)           |
| 11       | 13     | 63     | 0.2     | 37.1           | 11 (3)           |
| 12       | 14     | 65     | 0.3     | 34.8           | 11 (3)           |
| 13       | 15     | 65     | 0.4     | 34.6           | 11 (3)           |
| 14       | 16     | 66     | 0.9     | 33.6           | 17 (3)           |
| 4        | 64     | 54     | 0.1     | 46.1           | 8 (3)            |
| 6        | 64     | 57     | 0.1     | 42.5           | 10 (3)           |
| 8        | 64     | 61     | 0.3     | 38.7           | 11 (3)           |
| 10       | 64     | 63     | 0.9     | 36.1           | 15 (2)           |
| 12       | 64     | 57     | 4.5     | 38.6           | 40 (1)           |
| 14       | 64     | 25     | 6.6     | 68.6           | 74 (0)           |

The 15-variant average understates the realistic case (it includes crop 80 %,
flip, border and letterbox, which pHash cannot match). On the 9 "core"
variants (identical + the 8 above), 8/10 gives hit 86.1 %, wrong 0.1 %,
fall-through 13.8 %, FP 9; 6/8 gives 84.1 / 0.1 / 15.8 / 8; 10/12 gives
86.6 / 0.1 / 13.3 / 11; 14/16 gives 83.7 / 0.1 / 16.2 / 17. The ceiling of
~86 % is the icon / clear-art / clear-logo types (section 1).
Wrong-anime counts on positives are not monotonic in the threshold (7, 5, 7,
7, 12, 11, 8, 9, 16, 20, 46 for 4/6 ... 14/16) because the "one anime in range"
rule only sees rows inside the radius.

Cross-pair check (644 images: positive originals + negatives, 206 924 pairs
from different anime): 10 pairs are within every rule from 4/6 to 13/15, 11 at
14/16 and at 12/64, 14 at 14/64. Those 10 pairs are the duplicate-artwork case;
the count only grows past pHash 13.

### Recommendation

pHash <= 8, dHash <= 10 (the current provisional values), dHash kept
constrained, "one anime in range" rule kept.

- Episode thumbnails of the same franchise never come closer than pHash 10 and
  produce no hit at 8/10 (0 of 150); going to 10/12 adds hits (+2 pts overall)
  but also moves FP from 9 to 11 and starts to enter the zone where the nearest
  same-franchise frames sit.
- Between 6/8 and 8/10 the live gain is +4 points of hit rate (all variants) for
  +1 false positive (the 8/7 same-artwork pair) and +5 wrong-anime positives
  (7 -> 12 of 5 160, most from one icon image).
- False positives cannot reach 0 by tightening: 7 remain at 4/6 because they are
  duplicates of the same artwork under another catalog entry (pHash 0-4).
  Treating them as errors needs a different rule, not a lower threshold.
- Leaving the dHash unconstrained is worse at every radius >= 10 (wrong 0.9 % at
  10/64, 4.5 % at 12/64).
- 6/8 is the stricter alternative if a wrong anime is judged worse than a missed
  hit; it costs about 2 points on the core variants.

Optional follow-ups, not measured as changes: skip `clearart` / `clearlogo` /
`icon` rows in the index (9.6 % of rows, 10-18 % hit) and reject query or index
images with very low luminance variance (the one real wrong answer was two
near-black banners).

## 4. Latency

### 4.1 Full scan at 513 453 rows (throwaway table)

`tmp_hash_bench` (168 MB): same columns as `anime_media_hash`, primary key and
`sha256` index, one row per non-adult `anime_media` row (real `media_id` /
`anime_id`, so the joins are real), random 64-bit pHash/dHash. The SQL is the
exact `findNearest` shape (table name replaced), threshold 8, limit 10. Random
hashes put no row in range, so the join to `anime_media` was never executed
(`never executed` in EXPLAIN); with real matches the join adds a few rows only.
Plan: `Gather Merge` over a `Parallel Seq Scan` (2 workers), no index.
Table dropped afterwards (`\dt tmp_*`: none).

- **Cold**: before each query a 4 M-row filler table was written through
  shared buffers (128 MB) so Postgres' buffer cache held none of the bench
  pages (EXPLAIN: `shared hit=71 read=13628`). **The OS page cache was warm**:
  no root to drop it and Postgres was not restarted. These are not disk-cold
  numbers.
- Four runs; the backfill and its Postgres writes ran in parallel each time.

| Run | State               | n   | p50 ms | p95 ms | max ms |
| --- | ------------------- | --- | ------ | ------ | ------ |
| 1   | shared_buffers cold | 5   | 77     | 97     | 97     |
| 1   | warm                | 60  | 38.2   | 50.8   | 55.3   |
| 2   | shared_buffers cold | 5   | 86     | 132    | 132    |
| 2   | warm                | 60  | 68.1   | 331    | 468    |
| 3   | shared_buffers cold | 5   | 107    | 229    | 229    |
| 3   | warm                | 60  | 71.2   | 92.9   | 108.5  |
| 4   | shared_buffers cold | 5   | 84     | 145    | 145    |
| 4   | warm                | 60  | 50.2   | 73.9   | 84.9   |

(Run 1: bench-only with the final cold procedure, ~46 k index rows. Run 2:
inside the full calibration, ~53 k. Runs 3 and 4: bench-only reruns at ~100 k
and ~112 k rows. An earlier run whose "cold" had been timed after an EXPLAIN
was discarded for cold; its warm numbers were 40 / 54 / 70 ms.) The spread (warm p95 51-331 ms) follows
machine load, not the query. `EXPLAIN (ANALYZE, BUFFERS)` warm: execution
37.5 ms, 13 699 buffers hit. Worst measured query: 468 ms, below the 800 ms cap.
`EXPLAIN` of the same query on the **real** 33 k-row table chose a hash join
(three processes each scanning the hash side, 21.5 ms), a different plan from
the 513 k bench table (stats-dependent); the real table must be re-explained
after the backfill.

### 4.2 Exact lookups

| Lookup                                | Table size | n   | p50 ms | p95 ms | max ms |
| ------------------------------------- | ---------- | --- | ------ | ------ | ------ |
| `findBySha256` (real table, partial)  | ~70-110 k  | 50  | 1.8    | 3.4    | 16     |
| `sha256` index lookup + joins (bench) | 513 k      | 50  | 2.0    | 4.2    | 16     |
| `findBySrc` (real `anime_media`)      | ~527 k     | 50  | 33.5   | 45.7   | 49.3   |

`findBySrc` ranged p50 21-40 ms, p95 27-84 ms, max 147 ms over the runs: its
plan is a `Parallel Seq Scan` on `anime_media` filtered by `src` (the existing
indexes do not lead with `src`). Fine for the URL path today, but it is the
slowest exact lookup.

### 4.3 End-to-end hash step (50 real images, sequential, ~68 k index rows)

| Stage                                            | p50 ms   | p95 ms   | max ms   |
| ------------------------------------------------ | -------- | -------- | -------- |
| `computeImageHashes` (raw bytes, sharp + hashes) | 8.6      | 26.5     | 46.2     |
| `findBySha256`                                   | 1.7      | 3.9      | 6.4      |
| `findNearest` (partial index, 68 k rows)         | 11.3     | 17.7     | 22.3     |
| **Total**                                        | **22.7** | **38.4** | **58.5** |

Projection at full size: replace the `findNearest` row by the 513 k scan above
(p95 51-331 ms), so the step is roughly hash p95 26 ms + sha 4 ms + scan p95
51-331 ms = 80-360 ms (sum of p95s, an upper bound); under the 800 ms cap in
every measured run, but with a thin margin on a loaded machine.

## Limitations

- **Partial index** (10-17 % of rows while measuring). Real wrong-anime and
  false-positive counts at 513 k will differ: more candidates can only add
  false positives for visually unrelated images, and having both siblings of a
  duplicated artwork indexed turns today's 9 duplicate-artwork hits into
  fall-throughs (ambiguity rule). Hit rates will change with the media-type
  mix too (the sample over-represents rare types).
- The sample is biased to what the backfill had indexed (lowest `anime_media`
  ids first, which skews to older entries and to a few CDNs).
- Cold-cache numbers are shared-buffers-cold only (OS cache warm).
- Latency is from a loaded development machine, with the backfill writing in
  parallel; the scan plan chosen at 513 k was observed on a throwaway table,
  not the real one.
- Negatives are only 240 images (90 for "other anime"); 60 `neg-other` samples
  were lost to self hits. 5 of the 9 false positives (the two queries of one URL and the 3
  same-anime hits) and most wrong-anime positives were not inspected visually.
- Variants are synthetic (sharp); real uploads (screenshots, phone photos,
  social-media recompression with mixed crops) are not covered.
- Identical-byte SHA-256 matched only 89 % after re-download; the 11 % was not
  analysed.
- Re-run `bun scripts/image-hash-calibration.ts <dir>` and
  `bun scripts/image-hash-calibration/postprocess.ts <dir>` after the backfill
  completes before fixing the thresholds.
