# Scene index throughput levers (S18, T25)

Question: the user wants to replace trace.moe completely, i.e. index the whole catalog
(~454 k non-adult episode rows, 28.8 k anime). The pilot pipeline would take ~8 months of CPU.
Two levers were measured, each behind a flag with the old behaviour as default
(`scripts/scene-index/run.ts --decode all|keyframe|sample:N --hwaccel vaapi`, or env
`DECODE` / `HWACCEL`). Measured 2026-12-16 on this machine (12 cores, 15 GB) while another
Postgres benchmark was running (load average 6-9), so **wall times are pessimistic for the
CPU-bound modes; CPU seconds are the robust number**.

## Hardware finding (read this first)

- `/dev/dri/renderD128` is **not** the Intel Iris Xe: `lspci` shows an AMD Navi 44 (Radeon RX 9050/9060 XT)
  driven by Mesa `radeonsi`. ffmpeg's VAAPI works on it (checked with a synthetic H.264 file: exact
  frame count, `scale_vaapi` + `hwdownload`). **QSV fails** ("Device creation failed"): no Intel render node.
- Real streams of all 12 test episodes (H.264, 358p-1080p, providers hop/sun) decoded on VAAPI with no
  fallback (`[hw-fallback]` count 0 in the six logs). HEVC/AV1 were not exercised. On any failure
  `withHwFallback` re-indexes the window in software and logs `[hw-fallback]`.
- `vainfo` is not installed (not needed; not installed on purpose).

## Method

- 12 episodes taken from the 100-anime pilot (`~/anidev-scene-pilot-100`) with in-pass positives,
  one per (height, provider) bucket first: 358p, 360p x6, 478p x2, 480p, 720p, 1080p; providers hop and sun
  (`throughput-subset.ts`, seed fixed, same 8-minute windows as the pilot: `windowStart` is seeded).
  97.1 minutes of video, 354.5 MB downloaded **per mode** (lowest HLS variant, as the pilot does).
- Each mode = one `run.ts` process, `CONCURRENCY=1`, `FFMPEG_THREADS=1` (pilot defaults), fresh data dir
  `~/anidev-scene-throughput/<mode>` (the pilot index is untouched). CPU = bash `time` user+sys of the whole
  process tree (bun + ffmpeg children). Wall per window = sidecar `wallMs` (download + decode + fingerprint).
- Non-default modes do not extract in-pass positives (query frames stay in the pilot dir).
- `keyframe`: `-skip_frame nokey` as input option; real pts from `showinfo` (needs `-v info`) are
  assigned after ffmpeg exits (relative to the first keyframe, offset by the window start); the trace.moe
  dedup then runs on the buffered descriptors. `sample:N`: all frames decoded, `fps=N` before the scale
  (frame k = `start + k/N`). `vaapi`: `-hwaccel vaapi -hwaccel_device /dev/dri/renderD128
  -hwaccel_output_format vaapi`, `scale_vaapi=w=320:h=180,hwdownload,format=nv12`, rgb24 by swscale.
- `base-sw` is the unchanged pipeline re-run; its index is byte-identical in results to the pilot's
  (accuracy rows below match to the digit), which validates the refactor.

## Throughput (12 episodes, 97.1 video minutes)

| mode                           | wall s/window | video min per min | CPU s per video min | CPU % of one core | MB    | MB/s | frames decoded | rows kept | rows per video s |
| ------------------------------ | ------------- | ----------------- | ------------------- | ----------------- | ----- | ---- | -------------- | --------- | ---------------- |
| base-sw (all frames, software) | 19.0          | 25.6              | 7.6                 | 260               | 354.5 | 1.56 | 140207         | 51511     | 8.84             |
| pass-hw (all frames, VAAPI)    | 25.0          | 19.4              | 6.6                 | 180               | 354.5 | 1.18 | 140207         | 51719     | 8.88             |
| kf-sw (keyframes, software)    | 13.0          | 37.3              | 0.33                | 15                | 354.5 | 2.27 | 2113           | 2106      | 0.36             |
| kf-hw (keyframes, VAAPI)       | 12.5          | 39.0              | 0.27                | 12                | 354.5 | 2.37 | 2113           | 2107      | 0.36             |
| s3-sw (3 fps, software)        | 17.5          | 27.7              | 2.8                 | 100               | 354.5 | 1.69 | 17481          | 12341     | 2.12             |
| s3-hw (3 fps, VAAPI)           | 13.8          | 35.2              | 1.7                 | 74                | 354.5 | 2.14 | 17481          | 12359     | 2.12             |

Reading:

- **Bytes do not change**: HLS has no way to fetch only keyframes, so every lever downloads the same 354.5 MB.
  The floor is the download: ~12-13 s per 8-minute window = ~38 video minutes per minute.
- Decode is not the main cost of the pilot pipeline: fingerprinting is. In `pass-hw` the GPU decodes everything
  but CPU stays at 6.6 s/min (sharp + Color Layout + pHash/dHash of 12 k frames per window) and wall is even
  worse than software (hwdownload of 24 fps + pipe). **VAAPI on passthrough is not worth it.**
- VAAPI pays off only after sampling: s3-hw 1.7 vs s3-sw 2.8 CPU s/min (-39 %), wall 13.8 vs 17.5 s.
- Keyframe-only is the cheapest (0.3 CPU s/min, 22x less than base) but see accuracy.
- The pilot's own sidecars show 861 s of wall for these 12 windows (CONCURRENCY=2, shards, contention);
  the re-run is 228 s. Compare modes with each other, not with the old sidecar wall.

### Download throughput of this machine (download-only, `throughput-net.ts`, 5 episodes, 114.1 MB)

| SEGMENT_CONCURRENCY | gap between requests                             | MB/s | requests/s |
| ------------------- | ------------------------------------------------ | ---- | ---------- |
| 4                   | 105 ms (the 600 req/min proxy cap)               | 1.96 | 7.9        |
| 8                   | 105 ms                                           | 2.17 | 8.7        |
| 16                  | 105 ms                                           | 2.35 | 9.5        |
| 16                  | 20 ms (above the proxy cap; 3 episodes, 50.6 MB) | 2.48 | 13.5       |

The limit is **requests per second, not bandwidth**: 360p segments are ~0.25 MB, so 9.5 req/s is ~2.4 MB/s
(~19 Mbit/s). At the cap, MB/s scales with segment size (1080p windows reach higher MB/s but cost 3-5x the bytes).
The proxy cap is per IP and was respected by every indexing run.

## Accuracy vs the 100-anime pilot

Re-indexing all 160 pilot episodes per mode would cost 4.3 GB each, over the 1.5 GB limit, so the evaluation
uses the 12-episode subset: for each mode a merged index = pilot index with those 12 episodes replaced by the
mode's windows (`throughput-accuracy.ts`, symlinks, 698 k rows for the passthrough). Queries: the pilot's original
positives of those 12 episodes (n = 33: 16 in-pass, 17 secondary-provider) and all 290 negatives, searched through
the unmodified evaluator (`runConfig`). Small n: one query = 3 points; treat differences under ~6 points as noise.

| mode            | config               | rows replaced | top-1 anime | top-1 +-5 s | in-pass anime / +-5 s | secondary anime / +-5 s |
| --------------- | -------------------- | ------------- | ----------- | ----------- | --------------------- | ----------------------- |
| pilot (control) | cl-l2 cut            | 51511         | 90.9%       | 90.9%       | 93.8% / 93.8%         | 88.2% / 88.2%           |
| pilot (control) | phash+dhash hashTrim | 51511         | 93.9%       | 90.9%       | 93.8% / 93.8%         | 94.1% / 88.2%           |
| base-sw         | cl-l2 cut            | 51511         | 90.9%       | 90.9%       | 93.8% / 93.8%         | 88.2% / 88.2%           |
| base-sw         | phash+dhash hashTrim | 51511         | 93.9%       | 90.9%       | 93.8% / 93.8%         | 94.1% / 88.2%           |
| pass-hw         | cl-l2 cut            | 51719         | 90.9%       | 90.9%       | 93.8% / 93.8%         | 88.2% / 88.2%           |
| pass-hw         | phash+dhash hashTrim | 51719         | 93.9%       | 90.9%       | 93.8% / 93.8%         | 94.1% / 88.2%           |
| kf-sw           | cl-l2 cut            | 2106          | 72.7%       | 69.7%       | 62.5% / 56.3%         | 82.4% / 82.4%           |
| kf-sw           | phash+dhash hashTrim | 2106          | 69.7%       | 69.7%       | 62.5% / 62.5%         | 76.5% / 76.5%           |
| kf-hw           | cl-l2 cut            | 2107          | 72.7%       | 69.7%       | 62.5% / 56.3%         | 82.4% / 82.4%           |
| kf-hw           | phash+dhash hashTrim | 2107          | 69.7%       | 69.7%       | 62.5% / 62.5%         | 76.5% / 76.5%           |
| s3-sw           | cl-l2 cut            | 12341         | 90.9%       | 87.9%       | 93.8% / 87.5%         | 88.2% / 88.2%           |
| s3-sw           | phash+dhash hashTrim | 12341         | 87.9%       | 87.9%       | 87.5% / 87.5%         | 88.2% / 88.2%           |
| s3-hw           | cl-l2 cut            | 12359         | 90.9%       | 90.9%       | 93.8% / 93.8%         | 88.2% / 88.2%           |
| s3-hw           | phash+dhash hashTrim | 12359         | 87.9%       | 87.9%       | 87.5% / 87.5%         | 88.2% / 88.2%           |

- **Hardware decode is accuracy-neutral**: pass-hw and kf-hw / s3-hw match their software twins to within one query
  (the VAAPI scaler differs slightly from swscale; 208 more rows survive dedup in pass-hw).
- **Keyframe-only loses 20+ points** (anime 91-94 % -> 70-73 %): one row every ~2.7 s, and a screenshot is rarely a
  keyframe frame of another encode. Not acceptable for a trace.moe replacement.
- **3 fps costs 0-6 points** (88-91 %), consistent with the pilot's 3 fps rows (91.8 / 91.1 % on the full set).
- Negatives: the lowest negative top-1 distance is 0.00 in every row, as in the pilot (the pre-existing
  low-information frames problem, S20a); false-positive behaviour was not re-evaluated here.

## Source availability sample (episode 1, 200 random non-adult anime with an episode-1 row)

`throughput-avail.ts`: playback API paced at 1.1 s, one `?refresh=1` plus up to 5 polls (2 s apart) when the
first answer is empty. Result: **67 / 200 = 33.5 % have a usable HLS/mp4 source** (95 % CI 27-40 %); only 2 were
cached already, 65 needed the refresh (a lazy-resolve cost of 10+ s each for the real run). Providers seen:
bee 59, sun 46, jkanime 31, animegratis 29, animeav1 25, hop 16, tioanime 14, henaojara 6, latanime 5, knob 4.

| split                         | available / sampled |
| ----------------------------- | ------------------- |
| TV                            | 30 / 58             |
| ONA                           | 11 / 33             |
| OVA                           | 10 / 17             |
| Movie                         | 8 / 36              |
| Special                       | 4 / 21              |
| Music                         | 4 / 35              |
| members, top third (>= 3221)  | 53 / 67 (79 %)      |
| members, middle third         | 13 / 68 (19 %)      |
| members, bottom third (< 376) | 1 / 65 (1.5 %)      |

Weighting by the sampled anime's episode count gives 36.1 %, by minutes of video 49.0 % (popular long series are
the ones with sources). The poll window was short; slow provider resolves may have been counted as "none", so
treat 33 % as a lower bound for ep 1.

## Full-catalog projection

Catalog (DB, non-adult, anime with episode rows): **28,796 anime, 454,074 episodes, 6.53 M minutes of video**
(parsed from `anime.duration`; 1,014 anime / 12,749 episodes have no duration and count as 0: +~2 % if 12 min each).

Assumptions (marked A): (A1) availability of episode 1 stands for the anime's whole run (optimistic for long
series with gaps); (A2) cost is linear in minutes, full episodes cost the same per minute as the 8-minute windows;
(A3) average 3.65 MB per video minute (354.5 MB / 97.1 min, lowest variant; the mix includes 1080p and 720p sources);
(A4) sources are HLS and clean (hardsub sources, encrypted playlists and mp4-with-seek are not in the sample);
(A5) CPU numbers are single-process `CONCURRENCY=1` and scale linearly across the 12 cores until the network binds.

Indexed share: 49 % of minutes (3.2 M min, ~164 k episodes at 36 %) is the central estimate; 100 % is the upper bound.

| mode                          | CPU s/min | CPU-days at 49 % of minutes | at 100 % | wall days on 12 cores (CPU only, 49 %) |
| ----------------------------- | --------- | --------------------------- | -------- | -------------------------------------- |
| base-sw (pilot pipeline)      | 7.6       | 281                         | 574      | 23                                     |
| pass-hw                       | 6.6       | 244                         | 499      | 20                                     |
| s3-sw                         | 2.8       | 104                         | 212      | 9                                      |
| **s3-hw (best accurate)**     | 1.7       | **63**                      | 128      | **5.3**                                |
| kf-sw / kf-hw (70 % accuracy) | 0.3       | 11                          | 23       | 1                                      |

Download is the binding constraint and no decode lever changes it:

|                                                 | at 49 % of minutes | at 100 % |
| ----------------------------------------------- | ------------------ | -------- |
| video minutes                                   | 3.2 M              | 6.5 M    |
| downloaded (3.65 MB/min)                        | **11.7 TB**        | 23.8 TB  |
| days at 2.35 MB/s (proxy request cap, measured) | **57 days**        | 117 days |
| days at 2.48 MB/s (cap lifted to 13.5 req/s)    | 54 days            | 111 days |

So with `s3-hw` the CPU needs ~5 days on this machine but the stream proxy path needs ~2 months: **~11x CPU headroom;
the project is bandwidth/request-rate bound**. Storage of the result is small: 3 fps keeps ~127 rows per video minute x 53 B = ~6.7 KB/min, ~21 GB at 49 % of
the minutes (44 GB at 100 %), before any Postgres overhead or index.

## Recommendation

1. Make `sample:3` + VAAPI (fallback to software) the bulk indexing mode: 4.5x less CPU than the pilot
   pipeline (7.6 -> 1.7 CPU s/min) for 0-6 accuracy points. Do not use keyframe-only. Do not use VAAPI for passthrough.
2. The next lever is not decode: fingerprinting is now the CPU floor (sharp hashing of ~1,000 kept frames per window), and
   the real wall is the download. Options to measure next: fetch segments directly from the provider CDN (bypassing
   the app proxy's 600 req/min per-IP cap), several egress IPs, and picking the lowest variant (already done).
3. Prioritise by popularity: the top third of anime holds 79 % availability and most of the minutes; indexing it first
   covers the queries that matter long before the full 2-month crawl.

## Reproduce

```bash
# env as in run.ts; dev server + scraper up; nothing else using the playback API
SCENE_PILOT_DIR=~/anidev-scene-pilot-100 bun scripts/scene-index/throughput-subset.ts ~/anidev-scene-throughput/manifest.json 12
SCENE_PILOT_DIR=~/anidev-scene-throughput/s3-hw CONCURRENCY=1 bun scripts/scene-index/run.ts \
  --manifest ~/anidev-scene-throughput/manifest.json --no-negatives --decode sample:3 --hwaccel vaapi
bun scripts/scene-index/throughput-report.ts ~/anidev-scene-throughput base-sw s3-hw   # needs modes.out (bash `time` blocks)
bun scripts/scene-index/throughput-accuracy.ts ~/anidev-scene-pilot-100 ~/anidev-scene-throughput base-sw s3-hw
bun scripts/scene-index/throughput-avail.ts ~/anidev-scene-throughput/avail.json 200
```
