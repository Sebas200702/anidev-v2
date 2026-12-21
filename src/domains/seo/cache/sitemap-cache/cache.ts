/**
 * Stale-while-error caches of the sitemap documents and their page layouts.
 *
 * @module domains/seo/cache/sitemap-cache/cache
 * @remarks Keys are built from the segment or file name, never from user input. Fresh for a day.
 */
import { CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { SITEMAP_CACHE_PREFIX } from '@seo/constants'
import type {
  SitemapEntityRow,
  SitemapPageLayout,
} from '@seo/repositories/sitemap-entities'

/** XML document by name (`index` or `<segment>-<page>`). */
export const sitemapXmlCache = defineCache<string, [name: string]>({
  key: (name) => `${SITEMAP_CACHE_PREFIX}:${name}`,
  ttl: CacheTtl.Long,
})

/** Page layout of a keyset segment. */
export const sitemapLayoutCache = defineCache<
  SitemapPageLayout,
  [segment: string]
>({
  key: (segment) => `${SITEMAP_CACHE_PREFIX}:layout:${segment}`,
  ttl: CacheTtl.Long,
})

/** Whole row list of a small segment. */
export const sitemapRowsCache = defineCache<
  SitemapEntityRow[],
  [segment: string]
>({
  key: (segment) => `${SITEMAP_CACHE_PREFIX}:rows:${segment}`,
  ttl: CacheTtl.Long,
})
