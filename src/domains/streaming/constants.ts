/**
 * Streaming domain constants — the miruro playback proxy configuration.
 *
 * @module domains/streaming/constants
 *
 * **Runbook — upstream rotation (owner decision #5, approved plan L1)**
 *
 * The scraper runs a daily canary against miruro (bundle hash, SSR seal key,
 * identity version — `miruroCanary.ts` in the scraper repo). When upstream
 * rotates its material, the canary alerts the maintainer BEFORE playback
 * breaks, and the maintainer updates this deployment:
 *
 * 1. Rotated seal key (`PUBLIC_PROXY_OBF_KEY`) → set `MIRURO_SEAL_KEY` in the
 *    anidev env to the new 32-hex key (no code change; it defaults to the key
 *    captured from the SSR bundle on 2026-12-08). Deploy + confirm the canary
 *    passes.
 * 2. Rotated provider hosts (the CDN behind `echomeadow`, `ultracloud`, …) →
 *    add the new hostname to {@linkcode UPSTREAM_HOST_HEADERS} below (code
 *    change + deploy). A host missing from the map is rejected by the SSRF
 *    allow-list with `400 STREAM_HOST_NOT_ALLOWED`.
 * 3. keeply proxies (`s1`/`s2.keeply.top`) replaced → update
 *    {@linkcode PROXY_A_URL}/{@linkcode PROXY_B_URL} below.
 *
 * What breaks when nobody acts, and what users see:
 * - Rotated seal key: every cached source `src` token unseals to garbage →
 *   every stream request answers `400 STREAM_SOURCE_INVALID`; the player
 *   shows a source error and nothing plays.
 * - Rotated provider hosts: `400 STREAM_HOST_NOT_ALLOWED` per request.
 * - Replaced keeply proxies: upstream fetches fail →
 *   `503 STREAM_UPSTREAM_ERROR` (the player retries and falls back).
 *
 * Seal-key values are NOT secrets in the cryptographic sense — miruro serves
 * the key publicly in its SSR (`PUBLIC_PROXY_OBF_KEY`) — but they stay
 * server-side here: nothing proxy-related enters `PUBLIC_*` env vars
 * (ROADMAP.md:177).
 */
import type { StreamProxyKind } from './types/streaming-types'

/** `PUBLIC_PROXY_A` verbatim from the miruro watch SSR bootstrap env. */
export const PROXY_A_URL = 'https://s1.keeply.top/'

/** `PUBLIC_PROXY_B` verbatim; the serve-time fallback mirror of {@linkcode PROXY_A_URL}. */
export const PROXY_B_URL = 'https://s2.keeply.top/'

/** Proxy kinds accepted in rewritten sub-request paths (zod + parse). */
export const STREAM_KINDS = ['pl', 'seg', 'vtt', 'sb', 'sp'] as const

/**
 * Bundle suffix map (`tr` at offset 25981 of the unseal chunk), keyed by the
 * anidev proxy kind vocabulary.
 */
export const PROXY_SUFFIXES: Record<StreamProxyKind, string> = {
  pl: '/pl.m3u8',
  seg: '/seg.jpg',
  vtt: '/sub.vtt',
  // Storyboard kinds are always fetched directly; the suffixes only complete the record.
  sb: '/sub.vtt',
  sp: '/seg.jpg',
}

export * from './host-headers'

/** Default signed-URL lifetime: long enough to cover one full playback. */
export const STREAM_URL_TTL_SECONDS = 86_400

/**
 * Width of the fixed windows signed expiries are rounded up to, so every
 * viewer of a source minted in one window gets byte-identical URLs the edge
 * can share. A URL lives between its TTL and TTL + this window.
 */
export const STREAM_EXPIRY_WINDOW_SECONDS = 21_600

/** `Cache-Control` for immutable media (segments, keys, subtitle tracks). */
export const STREAM_MEDIA_CACHE_CONTROL =
  'public, max-age=86400, s-maxage=86400, immutable'

/** `Cache-Control` for rewritten playlists (stable VOD within a window). */
export const STREAM_PLAYLIST_CACHE_CONTROL = 'public, max-age=60, s-maxage=300'

/** `Cache-Control` for anything the edge must not keep. */
export const STREAM_NO_STORE_CACHE_CONTROL = 'no-store'

/** Cap for buffering an upstream manifest for rewriting (playlists are KBs). */
export const STREAM_MAX_MANIFEST_BYTES = 8 * 1024 * 1024

/** Handshake timeout: aborts the wait for upstream headers, not the body. */
export const STREAM_UPSTREAM_HANDSHAKE_TIMEOUT_MS = 8000

/** Browser-like UA for CDN compatibility (same string the media proxy sends). */
export const STREAM_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

/**
 * Referer origins the providers' CDNs trust, tried in order when an unmeasured
 * host answers 403 to a direct fetch. These change far less often than the CDN
 * hostnames themselves; the winner is remembered per host.
 */
export const UPSTREAM_REFERER_CANDIDATES = [
  'https://strm.cx',
  'https://megaplay.buzz',
  'https://krussdomi.com',
] as const

/** How long a learned referer profile is reused for a host. */
export const UPSTREAM_LEARNED_PROFILE_TTL_MS = 6 * 60 * 60 * 1000

/** Maximum learned host profiles kept in memory (oldest evicted first). */
export const UPSTREAM_LEARNED_PROFILE_MAX = 500

/** Cap for buffering a storyboard VTT (measured 20-40 KB; 284 cues). */
export const STORYBOARD_MAX_BYTES = 1024 * 1024

/** Largest sprite edge the player may be asked to decode (GPU texture limit). */
export const STORYBOARD_MAX_EDGE_PX = 8192

/** Browser cache ceiling for a rewritten storyboard VTT (never past its signature). */
export const STORYBOARD_VTT_MAX_AGE_SECONDS = 3600

/** Browser cache lifetime of a sprite (immutable per content hash). */
export const STORYBOARD_SPRITE_MAX_AGE_SECONDS = 21_600

/** Compression negotiation forwarded upstream, mirroring the media proxy. */
export const STREAM_ACCEPT_ENCODING = 'gzip, deflate, br'
