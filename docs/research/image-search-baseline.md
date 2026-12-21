# Image search baseline (per-layer resolution, accuracy, latency)

Measures how the `auto` cascade (hash layer 0, trace.moe, AnimeTrace, Gemini)
behaves on a fixed evaluation set: how many images each layer resolves, how
many end in Gemini, accuracy and latency per resolving layer.

## Method

- Tool: `bun scripts/image-search-baseline.ts [--limit N] [--kinds art,crop] [--out <dir>] [--no-llm] [--concurrency N] [--set <dir>]`
  (helpers in `scripts/image-search-baseline/`). Default output is a `mktemp -d`
  directory outside the repo with `results.json` and `summary.txt`.
- Calls `imageSearchService.searchByImage` in-process (no HTTP, so route rate
  limits do not apply), sequentially by default, mode `auto`, default env budget.
- No pollution, via `ImageSearchDeps`: `cacheGet` returns `null` and `cacheSet`
  is a no-op (no Dragonfly result cache read or write, feedback token included),
  `learned.record` is a no-op (no write-back), `hash.learned.incrementHit` is a
  no-op. `--no-llm` sets `llmConfigured: false`. The script prints the
  `image_search_learned_hash` row count before and after.
- Evaluation set: the 200-image Gemini set (768 px JPEG q85, fixed seed):
  art 50, crop 50, screenshot 40, cover 30, banner 30. `truth` is the expected
  `mal_id`.
- Scoring: exact = top result `malId` equals truth. Franchise = exact, or in the
  truth's relation closure (3 hops over `anime_relation`, excluding `Character`
  and `Other`, both directions), or the same title stem (first word of the title,
  at least 4 characters); same definition as the Gemini evaluation `analyze.py`.
- Resolving layer = `layer` of the response when it has at least one result;
  `hash` is split into catalog and learned by `hashMatch.origin`. "Autonomous"
  coverage = resolved by a layer other than Gemini and correct.
- Gemini cost: calls x $0.00054 (Flash-Lite, ~$0.54 per 1,000 images, L17 in
  `odd/tasks/image-search.md`).

## Dry runs (not the baseline)

Index at run time: 316,970 to 318,970 rows with `status='ok'` (backfill still
filling). Learned rows before/after: 0/0 in both runs.

`--limit 20 --no-llm` (round-robin over kinds, 4 per kind):

| layer        | n   | exact | p50 ms | p95 ms |
| ------------ | --- | ----- | ------ | ------ |
| hash_catalog | 7   | 100%  | 71     | 106    |
| none         | 13  | -     | 341    | 5001   |

`--limit 10` with Gemini (2 per kind): 3 hash_catalog (100% exact), 7 Gemini
(7 calls, 29% exact, 43% franchise, p50 1948 ms), est. $0.0038.

Finding: every trace.moe call returned HTTP 402 during these runs (quota or
payment problem with the configured key), so trace.moe resolved nothing. Fix or
rotate the key before the full run, otherwise the trace.moe row is meaningless.

## Full run (200 images)

> PLACEHOLDER: to be filled by the full run after the catalog hash backfill
> finishes and the hash step changes land. Record: date, commit, index size
> (`select count(*) from anime_media_hash where status='ok'`), the two tables
> printed by the script, and the trace.moe status.

## Limitations

- Sequential single-user timing from one machine; production latency differs.
- Tiny dry-run samples; no conclusions about accuracy.
- trace.moe and Gemini depend on external quotas; 402/429 end as unresolved or
  fall through, and are not counted as errors in the table.
- The set was drawn from catalog entries, so catalog hash hits on covers and
  banners are optimistic compared with arbitrary user uploads (re-encoded at
  768 px, but derived from the indexed originals).
- Accuracy per layer uses the top result only, regardless of `confident`.
