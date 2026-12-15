# Image search: strategy for the single VPS

Date: 2026-12-15. Scope: adapt the "search by image, low-cost options" study to this project:
`anidev-v2` (app) plus `anime-scraper-v2` (ingest) on one VPS with 4 cores, 8 GB of RAM and
100 GB of SSD (`ROADMAP.md` D8). Feature document: `odd/tasks/image-search.md`. Nothing here is
built yet; every size, time and memory figure below is an estimate until measured.

## 1. Summary

The browser computes the image embedding; the server only compares vectors.

- **One base model in the browser**, shared by every image category. The user downloads it once,
  and only when they open image search.
- **One index per category in PostgreSQL**, through `pgvector` (already planned as stage 3 of
  D3).
- **The scraper builds the index** from the `*_media` rows it already ingests, with the same
  model on CPU.
- **First delivery: anime only** (posters, banners and art in `anime_media`). Episodes, manga,
  music and characters come later (section 7).

## 2. Resource budget

The stack uses about 20 % of the CPU and 2.5 GB of RAM today (reported by the owner). Estimated
additions:

| Piece                                             | RAM                        | CPU                        |
| ------------------------------------------------- | -------------------------- | -------------------------- |
| Inference per search                              | none on the VPS (browser)  | none on the VPS            |
| HNSW index, `halfvec(384)`, about 150 000 images  | about 200 MB of page cache | 1 to 5 ms per query        |
| Initial indexing (ONNX on CPU, 2 threads)         | about 400 MB while it runs | about 2 h on 2 cores, once |
| Incremental indexing                              | same, minutes per day      | low                        |

The 150 000 figure assumes about 30 000 anime with up to 5 images each. The result is about 3 GB
in normal use, so **no VPS upgrade is needed for this delivery**. Reasons to revisit that:

- Character search (CCIP) or any server-side inference fallback: the cost grows with traffic, and
  the 4 cores run out before the RAM does.
- A full episode-frame index: millions of vectors and video processing; the 100 GB disk is the
  limit.
- Disk in general: check what Postgres, the `/media` cache and MinIO already use.

Binary quantization (1 bit per dimension plus an int8 re-rank) is not needed at this scale. It
becomes relevant when one index passes about 1 million vectors.

## 3. Decisions

| Topic          | Decision                                         | Reason                                                                                       |
| -------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| First scope    | Anime only                                       | Smallest slice that validates the model, the index and the API                               |
| Index          | `pgvector` in PostgreSQL                         | Specialised HNSW index, no vectors held in the app's memory, room to grow                    |
| Episodes       | Thumbnails from `episode_media`, in a later step | Video is not on the VPS (D8); a thumbnail per episode gives an approximate match at no cost  |
| Inference      | Browser (WASM, WebGPU when present)              | The VPS pays nothing per search                                                              |
| Staff          | Text search only                                 | Identifying real people by face is biometric processing with strong legal limits             |
| Episode frames | Not planned                                      | Needs the video files and the right to process them                                          |

Alternatives weighed for the index: vectors as `bytea` scanned in the app's memory (lowest
maintenance, but the app holds the index and burns CPU per search), and an index downloaded by
the browser (zero server cost, but a larger first download and an index that goes stale).

## 4. Model choice comes first

General models are trained mostly on photographs, so quality on anime art must be measured before
any production code:

1. Collect 300 to 500 realistic query images with the correct anime noted: screenshots, crops,
   fan art, phone photos of a screen.
2. Compare DINOv3 ViT-S/16, DINOv2 ViT-S and MobileCLIP2-S0 on a sample of `anime_media`;
   measure recall@1 and recall@10.
3. Check licences before deciding. DINOv3 has Meta's own licence with usage restrictions; DINOv2
   is Apache 2.0 and is the safe choice if quality is close. MobileCLIP uses Apple's licence.
4. The winner fixes the vector size (384 or 512) and the quantized ONNX file. Sections 5 and 6
   assume 384.

Text-to-image search ("blue-haired girl with a sword") needs a CLIP-family model and is out of
scope.

## 5. Architecture

### 5.1 PostgreSQL with pgvector

Production runs `postgres:18-alpine` as an independent service. Build a small image on top of it
(`docker/postgres/Dockerfile`, like `docker/minio`) that compiles pgvector 0.8.1 or later, the
first release that supports PostgreSQL 18.

Do **not** switch to `pgvector/pgvector:pg18`. That image is Debian (glibc); moving an existing
data volume from musl to glibc changes collation order and can corrupt text indexes.

The same image goes into `docker-compose.yml`, the CI service in `.github/workflows/ci.yml` and
production (a manual change in Dokploy, after a backup: `docs/runbooks/backup-restore.md`).

### 5.2 Schema

```text
anime_media_embedding
  media_id   integer  PK, references anime_media(id) ON DELETE CASCADE
  anime_id   integer  NOT NULL   -- denormalized: group results without a join
  model      text     NOT NULL   -- model version; lets a new model reindex in place
  embedding  halfvec(384) NOT NULL
  INDEX hnsw (embedding halfvec_cosine_ops)
```

`anidev-v2` owns the DDL; the scraper mirrors it with `bun run schema:mirror`.

### 5.3 Indexing (anime-scraper-v2)

- A new `imageEmbedding` source on the `ingest.*` queue: one task per `anime_media` row with no
  embedding for the current model, created by the idempotent generator (M1 in the scraper's
  `docs/fill-and-refresh-strategy.md`).
- Download, resize to the model's input, normalize, run the model with `onnxruntime-node` capped
  at 2 threads, upsert the vector.
- Index poster, banner and art media types, at most about 5 per anime ordered by `priority`.
- The first full run goes in Mode A (isolated machine, then promote) or on the VPS at night with
  low priority. Incremental runs join the existing Dokploy schedules.

### 5.4 Search API (anidev-v2)

- `POST /api/search/image`, in the `search` domain, with `withZodValidation` and
  `withErrorHandling`. The body carries the vector and the model version; a version other than
  the indexed one is rejected.
- Query: nearest 50 rows by cosine distance, grouped by `anime_id` keeping the best distance,
  returned as the same cards `/api/search` returns.
- `no-store` response, its own rate-limit bucket, and the parental floor (`safe` / `full`)
  applied as in text search.

### 5.5 Client (anidev-v2)

- A camera button in the `/search` bar and in quick-search opens a panel to upload, paste or drop
  an image. It is an island loaded on demand.
- Inference runs in a Web Worker with `onnxruntime-web`. The full Transformers.js bundle is
  avoided because `client-budget.json` also counts lazy chunks; its ceiling will still need a
  small, documented raise.
- The ONNX model and the `.wasm` files are served from the project's own bucket
  (`S3_PUBLIC_URL`) and cached by the browser. The panel states the download size first.
- CSP (`src/config/security-headers.ts`): add `'wasm-unsafe-eval'` to `script-src` and the
  storage origin to `connect-src`.
- Browser preprocessing (canvas) must match the indexer's (sharp). A parity test requires a
  cosine similarity above 0.99 on reference images.

## 6. Verification

- Recall@1 and recall@10 per model, recorded in this document when measured.
- Integration test of the repository against a real pgvector database.
- Parity test between browser and indexer vectors.
- E2E: uploading a known poster returns its anime first; a cropped screenshot returns it in the
  top 10.
- `EXPLAIN ANALYZE` shows the HNSW index in use and a query under 20 ms.
- On the VPS after the first load: total RAM under 4 GB, idle CPU unchanged, then the same
  reading under 10 searches per second.

## 7. Later steps

1. **Episodes by thumbnail**: the same pipeline over `episode_media` (`media_type = 'thumbnail'`).
   Results show the anime and the approximate episode.
2. **Manga and music**: covers in `manga_media` and `music_media`, same model.
3. **"All" mode**: a linear classifier of a few KB on the same vector picks the indexes to query,
   or all small indexes are queried in parallel.
4. **Characters**: CCIP, a model trained for anime characters, on the server (about 150 MB) with
   a crop detector. Measure RAM and CPU first, and confirm its licence.
5. **Song audio**: Chromaprint identifies near-identical full recordings, not short microphone
   clips.

## 8. Risks

- **Quality on anime art**: unknown until section 4 is done.
- **Devices**: WebGPU is not everywhere and WASM is slower; a mid-range phone may take more than
  a second per image.
- **First load**: tens of MB over mobile data. Load only on demand and say the size.
- **Licences**: DINOv3, MobileCLIP and CCIP each need review before production use.
- **Production Postgres image**: the change is manual and touches the main database.
