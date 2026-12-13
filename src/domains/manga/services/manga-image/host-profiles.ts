/**
 * Measured manga image CDN hosts.
 *
 * @module domains/manga/services/manga-image/host-profiles
 */

/** Tuned defaults of one image CDN. */
export interface MangaImageHostProfile {
  /** Exact hostname (no subdomains). */
  exact?: string
  /** Dot-anchored suffix such as `.movietop.cc`; needs a subdomain. */
  suffix?: string
  /** Default `Referer` when the scraper sends none. */
  referer?: string
  /** Replaces the default browser-like `User-Agent` for this host. */
  userAgent?: string
  /** URLs carry an expiring token: cache them briefly. */
  isVolatile?: boolean
}

/** Honest client identity for MangaDex@Home nodes. */
export const MANGADEX_AT_HOME_USER_AGENT = 'AniDev/1.0'

/** Cache lifetime for hosts whose URLs expire (MangaDex@Home nodes). */
export const MANGA_IMAGE_VOLATILE_CACHE_TTL_SECONDS = 600

export const MANGA_IMAGE_HOST_PROFILES: readonly MangaImageHostProfile[] = [
  // NovelCool (img.movietop.cc and rotating subdomains).
  { suffix: '.movietop.cc', referer: 'https://www.novelcool.com/' },
  { suffix: '.mangakatana.com', referer: 'https://mangakatana.com/' },
  // MangaPill hotlink protection answers 403 without its Referer.
  { exact: 'cdn.readdetectiveconan.com', referer: 'https://mangapill.com/' },
  { exact: 'cdn1.intomanga.com', referer: 'https://inmanga.com/' },
  { exact: 'static.mangaflix.net', referer: 'https://mangaflix.net/' },
  { exact: 'uploads.mangadex.org' },
  // MangaDex@Home nodes: per-chapter tokens in the path, short-lived.
  {
    suffix: '.mangadex.network',
    isVolatile: true,
    // Cold pages answer 404 to browser-like agents but stream to plain ones.
    userAgent: MANGADEX_AT_HOME_USER_AGENT,
  },
]
