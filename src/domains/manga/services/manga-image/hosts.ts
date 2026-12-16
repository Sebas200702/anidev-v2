/**
 * Per-host profiles of the manga image CDNs.
 *
 * @module domains/manga/services/manga-image/hosts
 * @remarks
 * The SSRF guard itself is the shared public-DNS-name policy
 * (`assertUpstreamHostAllowed`, re-run on every redirect hop by the fetch
 * layer): provider CDNs rotate hostnames, so they are not allow-listed by
 * name. This table only tunes the DEFAULT `Referer` and the cache lifetime of
 * the hosts measured so far. Matching is exact or on a dot-anchored suffix, so
 * look-alikes (`movietop.cc.evil.com`, `evilmovietop.cc`) never inherit a
 * profile. Headers from the scraper (`MangaPages.headers`) win over defaults.
 */
import {
  assertUpstreamHostAllowed,
  mergeRowHeaders,
} from '../../../streaming/hosts'
import { MANGA_IMAGE_CACHE_TTL_SECONDS } from '../../cache/manga-image-cache/constants'
import {
  MANGA_IMAGE_HOST_PROFILES,
  MANGA_IMAGE_VOLATILE_CACHE_TTL_SECONDS,
} from './host-profiles'
import type { MangaImageHostProfile } from './host-profiles'

export { MANGA_IMAGE_VOLATILE_CACHE_TTL_SECONDS }

const normalizeHost = (host: string): string =>
  host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '')

/** @returns The profile of a known CDN host, or `undefined` (never for look-alikes). */
export const getMangaImageHostProfile = (
  host: string
): MangaImageHostProfile | undefined => {
  const normalized = normalizeHost(host)
  return MANGA_IMAGE_HOST_PROFILES.find(({ exact, suffix }) =>
    exact
      ? normalized === exact
      : normalized.endsWith(suffix as string) &&
        normalized.length > (suffix as string).length
  )
}

/**
 * Guards the host and builds the upstream headers.
 *
 * @param host - Hostname of the image URL
 * @param rowHeaders - Headers the scraper returned with the pages
 * @throws {DomainError} `STREAM_HOST_NOT_ALLOWED` for IPs, internal names, …
 */
export const resolveMangaImageHeaders = (
  host: string,
  rowHeaders: unknown
): Record<string, string> => {
  const base = assertUpstreamHostAllowed(host)
  const { referer, userAgent } = getMangaImageHostProfile(host) ?? {}
  return mergeRowHeaders(
    {
      ...base,
      ...(referer ? { Referer: referer } : {}),
      ...(userAgent ? { 'User-Agent': userAgent } : {}),
    },
    rowHeaders
  )
}

/** Seconds a fetched image may stay cached; short for expiring-URL hosts. */
export const resolveMangaImageCacheTtl = (host: string): number =>
  getMangaImageHostProfile(host)?.isVolatile
    ? MANGA_IMAGE_VOLATILE_CACHE_TTL_SECONDS
    : MANGA_IMAGE_CACHE_TTL_SECONDS
