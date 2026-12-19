/**
 * Per-host referer/origin allow-list for the playback proxy (also the SSRF
 * allow-list). Re-exported from `./constants`; see its runbook for rotation.
 *
 * @module domains/streaming/host-headers
 */
import type { UpstreamHeaders } from './types/streaming-types'

/**
 * Per-host referer/origin map — doubles as the SSRF allow-list.
 *
 * @remarks
 * A host without an entry is rejected BEFORE any network call
 * (`400 STREAM_HOST_NOT_ALLOWED`). Values are the referers the live keeply
 * proxy accepted on 2026-12-08 (`https://strm.cx/`, `https://ultracloud.cc/`);
 * `https://miruro.tv/` is NEVER sent — the live proxy answers 500 to it and
 * fetching the source site is out of scope. Rows may override per-request
 * through the cached source `headers` (see {@linkcode SAFE_ROW_HEADER_NAMES}).
 */
export const UPSTREAM_HOST_HEADERS: Record<string, UpstreamHeaders> = {
  'echomeadow.glowmoon.top': {
    Referer: 'https://strm.cx/',
    Origin: 'https://strm.cx/',
  },
  'fetch1.nexabloom.top': { Referer: 'https://megaplay.buzz/' },
  'hls.krussdomi.com': { Referer: 'https://krussdomi.com/' },
  's1.keeply.top': { Referer: 'https://strm.cx/' },
  's2.keeply.top': { Referer: 'https://strm.cx/' },
  'ultracloud.cc': { Referer: 'https://strm.cx/' },
  // Apex host of the krussdomi subtitle CDN (the suffix entry needs a subdomain).
  'krussdomi.com': {
    Referer: 'https://krussdomi.com/',
    Origin: 'https://krussdomi.com',
  },
  // YourUpload apex: answers 302 to a rotating `sNNN.vidcache.net` node (the
  // suffix entry below needs a subdomain).
  'vidcache.net': { Referer: 'https://www.yourupload.com/' },
}

/**
 * Suffix allow-list for known rotating CDN base domains.
 *
 * @remarks
 * Every key MUST start with a leading dot (`.domain.tld`) so lookalike domains
 * such as `evilglowmoon.top` and bare root domains never match. Exact matches
 * in {@linkcode UPSTREAM_HOST_HEADERS} take precedence.
 */
export const UPSTREAM_HOST_SUFFIX_HEADERS: Record<string, UpstreamHeaders> = {
  '.glowmoon.top': {
    Referer: 'https://strm.cx/',
    Origin: 'https://strm.cx/',
  },
  '.fernecho.top': {
    Referer: 'https://strm.cx/',
    Origin: 'https://strm.cx/',
  },
  '.nexabloom.top': { Referer: 'https://megaplay.buzz/' },
  '.krussdomi.com': { Referer: 'https://krussdomi.com/' },
  // `bee`/`bun` storyboard VTT and webp sprites (measured 2026-12-12: 200 with
  // this Referer, 403 with strm.cx or none).
  '.emeralddrift.world': { Referer: 'https://megaplay.buzz/' },
  '.keeply.top': { Referer: 'https://strm.cx/' },
  // `hop` HLS (Cat/Vid): the CDN answers 403 unless Origin accompanies Referer.
  '.advancedairesearchlab.xyz': {
    Referer: 'https://krussdomi.com/',
    Origin: 'https://krussdomi.com',
  },
  // `bee` HLS (Vidstream-1) behind megaplay.
  // Subtitle (VTT) CDNs: each answers 403 unless the matching Referer/Origin is sent.
  '.frostheron.top': {
    Referer: 'https://strm.cx/',
    Origin: 'https://strm.cx',
  },
  '.velvethollowmeadow.top': {
    Referer: 'https://strm.cx/',
    Origin: 'https://strm.cx',
  },
  '.sailorbitglade.top': {
    Referer: 'https://strm.cx/',
    Origin: 'https://strm.cx',
  },
  '.brightlight40.top': {
    Referer: 'https://strm.cx/',
    Origin: 'https://strm.cx',
  },
  '.mysubsplay.com': {
    Referer: 'https://megaplay.buzz/',
    Origin: 'https://megaplay.buzz',
  },
  '.anix.re': { Referer: 'https://megaplay.buzz/' },
  '.hianimetv.ch': { Referer: 'https://megaplay.buzz/' },
  '.playmudos.com': {
    Referer: 'https://jkanime.net/',
    Origin: 'https://jkanime.net',
  },
  '.ducvomes.com': {
    Referer: 'https://jkanime.net/',
    Origin: 'https://jkanime.net',
  },
  '.strem.io': {},
  // Spanish scraper sources (animeav1, tioanime, latanime, animegratis):
  // embed CDNs measured 2026-12-10; a wrong Referer answers 403/500.
  // MP4Upload `aN.mp4upload.com:183` (mp4).
  '.mp4upload.com': { Referer: 'https://www.mp4upload.com/' },
  // YourUpload `sNNN.vidcache.net:81xx` (mp4, reached via the apex redirect).
  '.vidcache.net': { Referer: 'https://www.yourupload.com/' },
  // Uqload `strmN.uqload.vc` (HLS master, variants and segments).
  '.uqload.vc': { Referer: 'https://uqload.com/' },
}

/**
 * Header names the row `headers` jsonb may set (case-insensitive): the
 * provider-supplied per-server headers measured in the SSR `sourcesData`.
 * Everything else (Cookie, Host, Connection, …) is dropped before merging.
 */
export const SAFE_ROW_HEADER_NAMES = [
  'Referer',
  'Origin',
  'User-Agent',
] as const
