# Storyboard thumbnails for the episode timeline (E10)

Status: approved and implemented on `feat/storyboards` (scraper) and `S-kun-2007/stream-storyboards` (app). Date: 2026-12-12.

Approved decisions: proxy the providers' own sprites through the signed proxy (no rehosting, no ffmpeg); partial coverage is fine (sources without a storyboard keep the client's hidden-video fallback); with `navigator.connection.saveData` the player loads neither the sprite nor the hidden-video preview (section 6).

## 1. Summary

- **Providers already expose storyboards.** Miruro's watch page (`sourcesData`) carries a `thumbnails` object for most providers: a WebVTT file whose cues point at a sprite image with `#xywh=` rectangles. This is the exact format the player already parses (`parseStoryboardVtt`). The scraper does not read the field today, so no storyboard has ever reached anidev.
- **Recommendation:** capture the provider VTT URL in the scraper, store it next to the source, and serve it through the existing signed streaming proxy with the sprite URLs rewritten. No ffmpeg, no transcoding, no new storage. Keep the hidden-video seek as the fallback for providers without a storyboard.
- Server-side generation is a poor fit (about 1 GB downloaded and decoded per episode, see section 3) and is only worth considering as a last resort for the few sources with no provider storyboard.

## 2. What the providers expose today

Evidence: the scraper fixture `tests/fixtures/miruro/watch-one-piece-ep1179-sub.html` (repo `anime-scraper-v2`, line 143, the SSR `sourcesData` chunk), the scraper methodology doc (`docs/miruro-scraping-methodology.md`, "Subtitulos" row: "+ sprite de thumbnails vtt"), and a live request made on 2026-12-12.

| Provider (Miruro key)        | `thumbnails` in `sourcesData`                                                                | Notes                                                                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `sun`                        | `{ vtt: "https://echomeadow.glowmoon.top/a/<sha256>.jpeg", sprite: null }`                   | VTT disguised as `.jpeg`, same trick as its subtitles. Verified live.                                                                           |
| `bee`, `bun`                 | `{ vtt: ".../preview/thumbnails.vtt", sprite: null }` on `emeralddrift.world`                | Verified live (section 7) with `Referer: https://megaplay.buzz/`; the earlier plain-`curl` challenge does not appear with the provider referer. |
| `hop`                        | `{ vtt: "https://subst.krussdomi.com/<id>/preview-ZNAN2.vtt", sprite: null }`                | Verified live (section 7).                                                                                                                      |
| `knob`                       | `{ vtt: "https://spr-cdn.winghoster.site/sprites/one-piece/1179/sprite.vtt", sprite: null }` | Host does not resolve (section 7): no storyboard for `knob` today.                                                                              |
| other servers in the fixture | `thumbnails: false`                                                                          | No storyboard.                                                                                                                                  |

The `sprite` field is `null` everywhere in the fixture; the sprite path lives inside the VTT cues.

Other providers in the scraper (`tatakai-provider.ts`, `jkanime-provider.ts`, `opensubtitles-provider.ts`) have no thumbnail or preview handling. I did not inspect their upstream payloads, so I cannot say whether they expose storyboards. No provider response contains `#EXT-X-IMAGE-STREAM-INF`: the one master playlist inspected in the docs (`BANDWIDTH=5500000, RESOLUTION=1920x1080`) is a plain single-variant master.

### Real storyboard measured (provider `sun`, One Piece ep 1179, 23:36)

Fetched with `Referer`/`Origin: https://ultracloud.cc` (the same headers the stream already needs). Without them the endpoint answers `403`.

| Item       | Value                                                                      |
| ---------- | -------------------------------------------------------------------------- |
| VTT        | 37 KB, 284 cues, one cue per 5 s (the last one 1 s)                        |
| Sprite     | one JPEG, 3200x5220 px, 3.05 MB, baseline, written by ffmpeg (`Lavc62`)    |
| Frame      | 320x180                                                                    |
| Grid       | 10 columns x 29 rows, row-major                                            |
| Cue sample | `00:00:05.000 --> 00:00:10.000` then `/a/<sha256>.jpeg#xywh=320,0,320,180` |

Two integration issues in the real data:

1. Sprite paths in the VTT are **origin-relative** (`/a/<hash>.jpeg#xywh=...`) and point at the provider CDN. The player's parser resolves them against the VTT URL, so served as-is they would hit our own origin or the provider directly (403 without referer). The backend must rewrite them.
2. The sprite is `image/jpeg` binary. The streaming proxy `vtt` kind normalizes text to `text/vtt` (`service.ts`), so the sprite must travel as kind `seg` (binary passthrough, `/seg.jpg` suffix in `constants.ts`).

Also: `emeralddrift.world`, `subst.krussdomi.com` and `spr-cdn.winghoster.site` are not known to the `src/domains/streaming/constants.ts` host allow-list (the SSRF guard). Each needs an entry with its referer, verified per host.

## 3. Options if a source has no storyboard

### 3.1 Server-side generation (ffmpeg)

Pipeline: `ffmpeg -i <hls> -vf "fps=1/5,scale=320:180,tile=10x29" -frames:v 1 sprite.jpg`, plus a script that writes the VTT. Cheaper variants use `-skip_frame nokey` to decode keyframes only.

Cost per episode (estimates, not measured here):

- **Bandwidth is the real cost.** Sampling frames from HLS still downloads the segments. The sample master is a single 1080p variant at 5.5 Mbps, so a 23.6 min episode is about `5.5 Mbps x 1416 s / 8` = 970 MB inbound. Keyframe-only decoding lowers CPU, not download, because TS segments cannot be fetched partially by keyframe. A multi-variant master allows the lowest variant (roughly 5-10x less), but many sources are single-quality.
- **CPU:** decoding all frames of 1080p H.264 for 24 min is on the order of a minute or more of one core; keyframe-only is several times less. This is the cost the architecture already rejected for transcoding (`unified-media-player.md` 3.1.1, case E). It is smaller than a transcode but not free, and it multiplies by catalog size.
- **Output:** about 3 MB sprite + 40 KB VTT per episode (as measured above). 10,000 episodes is roughly 30 GB in MinIO.

Timing:

| Strategy              | Pros                                       | Cons                                                                                                                                                                                                   |
| --------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| On first watch        | Pays only for watched episodes; no backlog | First viewer has no previews for minutes; source URLs are short-lived and signed, so the job must run while the resolved URL is valid; needs a queue and a worker so request handlers never run ffmpeg |
| Batch for the catalog | Previews always ready                      | Downloads about 1 GB per episode up front for episodes nobody watches; the scraper already struggles with provider rate limits and rotating CDNs                                                       |

Caching in MinIO: key `storyboards/{episodeId}/{sourceId}.vtt|.jpg`, immutable once written, long TTL (30-90 days) with lifecycle expiry; regenerate only when the source changes. Public-read bucket is already provisioned by `minio-init`, but sprites should be served through the app (or a signed URL) to keep the same signing model as streams.

Legal and ToS: I have not read any provider's ToS and this section is not legal advice. Points to settle with the user:

- Fetching an existing storyboard through the proxy is the same kind of access anidev already does for subtitles and streams.
- Generating sprites means downloading and decoding the full video, and storing derived frames of third-party copyrighted content in our own bucket. That is a materially larger footprint than proxying, and it is the part most likely to attract a takedown. It also increases load on providers that already use Cloudflare challenges and referer checks.
- Rehosting provider-made sprites in MinIO has the same storage-of-derived-content concern, smaller in scale.

### 3.2 Client-only generation

- **Existing fallback (hidden low-quality video seek):** already shipped. Cost is one extra decode pipeline plus network for each hover position; no data until the user scrubs; blocked when `saveData` is on. On low-end devices a second `<video>` with seeks is the main risk (memory and decoder contention). Quality is low and latency per frame is hundreds of ms.
- **WebCodecs keyframe sampling in a worker:** would need an HLS demuxer (mux.js or mp4box.js) in the worker, downloading segments just for previews, and decoding keyframes into an `OffscreenCanvas`. It duplicates the download of the segments the main player already fetches (unless sharing the hls.js loader), needs `VideoDecoder` (not on every low-end browser, and hardware decoder slots are scarce), and adds substantial code. Cost on low-end devices is higher than the hidden video, for a better result only after sampling finishes. I would not build this: the provider storyboards make it unnecessary for the common case. I did not benchmark either approach.

## 4. Recommendation and phased plan

Use provider storyboards via the existing proxy; keep the hidden video as the fallback; do not generate anything server-side for now.

### Phase 1: scraper captures the URL (small)

- In `src/libs/miruro/miruro-watch.ts` read `providers[].thumbnails` (object with `vtt` string, or `false`), validate as an https URL, and drop anything else.
- Add `thumbnailsUrl` (nullable) to `NormalizedVideoSource` (`src/libs/video-providers/types.ts`) and persist it as a nullable column on `episode_source`. Store per source, because each provider has its own storyboard and the player plays one source.
- Fixture test from the real SSR (`sun`, `hop`, `knob`, one with `thumbnails:false`).

### Phase 2: anidev serves it (medium)

- Add the three CDN hosts to the streaming allow-list with verified referers (re-verify at implementation time; hosts rotate).
- New signed route reusing the existing `vtt` shape: `/api/stream/{sourceId}/{expiry}/{hmac}/vtt/{sealedBlob}` where the blob is the upstream storyboard VTT URL. A dedicated handler (not the subtitle normalizer) does:
  1. fetch the VTT with the host headers;
  2. validate it starts with `WEBVTT` and every cue line is `path#xywh=x,y,w,h`;
  3. resolve each sprite path against the upstream VTT URL, dedupe the sprite URLs, and mint a signed `seg`-kind URL for each (`/api/stream/{sourceId}/{expiry}/{hmac}/seg/{blob}`);
  4. return the rewritten VTT as `text/vtt; charset=utf-8`.
- Sprite requests go through the existing `seg` passthrough. Ensure `Content-Type: image/jpeg` and `Cache-Control: private, max-age` of a few hours (sprite is immutable per hash).
- Mint `thumbnailsUrl` in `getEpisodePlayback` next to the source (per request, like the other signed URLs) and map it to `EpisodePlaybackSource.thumbnailsUrl`.
- Optional: cache the rewritten VTT in Dragonfly keyed by `sourceId` with a TTL shorter than the signature TTL.

### Phase 3 (only if needed): own storyboards

Only for episodes whose source has no provider storyboard and where the user decides the legal and cost trade-off is acceptable. Queue-based ffmpeg worker on first watch, lowest variant only, output in MinIO, same contract below. Do not start before Phase 2 coverage is measured.

### Contract the player consumes

No player change is required: it already takes `thumbnailsUrl` and `parseStoryboardVtt`.

- `EpisodePlaybackSource.thumbnailsUrl`: same-origin signed absolute path to a `text/vtt; charset=utf-8` document. Absent when the source has none.
- VTT body:

```
WEBVTT

1
00:00:00.000 --> 00:00:05.000
/api/stream/42/1700086400/<hmac>/seg/<blob>#xywh=0,0,320,180

2
00:00:05.000 --> 00:00:10.000
/api/stream/42/1700086400/<hmac>/seg/<blob>#xywh=320,0,320,180
```

- Cues: contiguous, sorted, in seconds covering the episode; fixed interval (5 s for `sun`, other providers may differ, the player must not assume it); frame size per cue (320x180 expected, any size accepted).
- Sprite: JPEG, grid row-major, max 4096 px width (browser texture limits; `sun` uses 3200 px wide, 5220 px high, which is within common limits but near the 8192 cap some mobile GPUs impose on height, so the backend should reject sprites above 8192 px in either dimension rather than assume). A single sprite per episode is the provider norm; multiple sprite files per VTT must work because the parser already handles per-cue URLs.
- Size budget: about 3 MB sprite, loaded lazily on the first hover/scrub, never on page load. Under `saveData`, the player already skips the video fallback; it should also skip the sprite (small follow-up: decide whether the sprite counts as the "small `.vtt`" or not).
- Failure: any fetch or parse error yields an empty cue list and the hidden-video fallback, as `load.ts` already does.

## 5. Open questions for the user

1. **ToS / legal:** are you comfortable proxying provider storyboards (same posture as subtitles)? And separately, do you accept generating or rehosting derived frames in MinIO (Phase 3 and optional rehosting)?
2. **Coverage:** is "providers that have a storyboard get previews, the rest use the hidden video" acceptable, or do you want previews on every source (forces Phase 3)?
3. **Sprite under `saveData`:** should a 3 MB sprite be skipped when the browser asks to save data, or is it acceptable on demand?
4. **Unverified providers:** `bee`/`bun` (Cloudflare challenge), `hop` and `knob` were not fetched here. Do you want a measured pass on them (sizes, referers, cue interval) before Phase 2?
5. **Where the allow-list lives:** adding three hosts to `constants.ts` is a security-sensitive change (SSRF guard); confirm you want it done per provider as verified, not wholesale.

## 6. Implementation and the saveData rule

Scraper (`/v1/resolve`): every resolved source carries `thumbnails?: { url: string, headers?: Record<string, string> }`. `url` is the provider's absolute https VTT URL (non-https or malformed values are dropped), `headers` are the same Referer/Origin the stream needs. The field is omitted when the provider has none.

App:

- The provider client validates `thumbnails` at the edge (a malformed value never drops the source) and `buildEpisodePlayback` keeps it in the 24 h playback cache entry of the source.
- `EpisodePlaybackSource.thumbnailsUrl` is minted per request in `getEpisodePlayback`: `/api/stream/{sourceId}/{expiry}/{hmac}/sb/{sealedVttUrl}`. It is omitted when the source has no storyboard or its host fails the host policy.
- The `sb` request fetches the VTT directly with the source headers over the host policy, rewrites every cue (sprite path resolved against the VTT URL) to `/api/stream/{sourceId}/{expiry}/{hmac}/sp/{sealedSpriteUrl}#xywh=...`, drops `NOTE`/`STYLE`/`REGION` blocks and answers `text/vtt; charset=utf-8`. It fails (503, the client keeps its fallback) for a body that is not WEBVTT, a cue payload that is not `path#xywh=x,y,w,h`, a rect beyond 8192 px, or a sprite on an unsafe host.
- The `sp` request streams the sprite with the source headers and refuses anything whose upstream type is not `image/*`.
- Caching: the VTT is `private, max-age=min(3600, seconds left on the signature)` because the sprite URLs it carries expire with the request's signature; a sprite is `private, max-age=21600` (immutable per hash). Nothing is cached server-side beyond the playback cache that already holds the source reference.

Rule the player must apply for `saveData` (both previews, not only the video fallback):

```ts
const saveData = navigator.connection?.saveData === true
// Skip both preview sources: no VTT fetch, no sprite fetch, no hidden video.
const thumbnailsUrl = saveData ? undefined : source.thumbnailsUrl
const useHiddenVideoPreview = !saveData && !thumbnailsUrl
```

The decision is taken when the source loads and re-evaluated on the connection's `change` event; when `saveData` is true the timeline simply shows no preview (time label only). Neither the VTT nor the sprite is requested, so no data is spent on previews.

## 7. Measured 2026-12-12 (One Piece ep 1179, fixture URLs, with provider headers)

| Provider    | VTT                                                           | Cues     | Frame   | Sprites                                                                         | Required headers                                                                            |
| ----------- | ------------------------------------------------------------- | -------- | ------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `sun`       | 37 KB, `text/vtt`, `.jpeg` path                               | 284, 5 s | 320x180 | 1 JPEG, 3200x5220, 3.05 MB                                                      | `Referer` and `Origin` `https://ultracloud.cc` (403 with `strm.cx` or no `Origin`)          |
| `hop`       | 21 KB, `application/octet-stream`                             | 284, 5 s | 320x180 | 6 JPEG, 3200x900 each, about 236 KB each, relative paths `preview-ZNAN2-NN.jpg` | `Referer: https://krussdomi.com/` (403 without)                                             |
| `bee`/`bun` | 21 KB, `application/octet-stream`, starts with a `NOTE` block | 283, 5 s | 160x90  | 3 WebP, `thumbnails/sprite_N.webp`, first 1760x810 and about 205 KB             | `Referer: https://megaplay.buzz/` (403 with `strm.cx` or none)                              |
| `knob`      | unreachable                                                   | n/a      | n/a     | n/a                                                                             | `spr-cdn.winghoster.site` does not resolve (`Could not resolve host`); nothing added for it |

Consequences: sprites are not only JPEG (the proxy forwards any `image/*`), several sprites per VTT are the norm for `hop` and `bee`, and the frame size differs per provider. Host policy: `sun` (`.glowmoon.top`) and `hop` (`.krussdomi.com`) were already tuned; `.emeralddrift.world` was added with the megaplay referer. `winghoster.site` was NOT added because it could not be confirmed.
