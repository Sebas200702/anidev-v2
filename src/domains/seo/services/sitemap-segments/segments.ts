/**
 * Sitemap segments of the entity pages (overview URLs).
 *
 * @module domains/seo/services/sitemap-segments/segments
 * @remarks
 * Hrefs come from the same builders the pages and links use. No entity table
 * has an update timestamp, so entries carry no `<lastmod>`.
 *
 * Large families (manga, character, staff, music) page by id range: the
 * layout (which id closes each page) is computed once per cache window and
 * every page is an index range scan. Small families (studio, magazine,
 * artist) cache their whole list, so the expensive floor query runs once per
 * window, not once per count and per page.
 */
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import {
  buildArtistSlug,
  buildArtistTabHref,
} from '@music/utils/artist-page-tab'
import { sitemapEntitiesRepository as repo } from '@seo/repositories/sitemap-entities'
import type {
  SitemapEntityRow,
  SitemapKeysetSource,
  SitemapListSource,
} from '@seo/repositories/sitemap-entities'
import { SITEMAP_CACHE_PREFIX, SITEMAP_PAGE_SIZE } from '@seo/constants'
import { cachedValue } from '@seo/services/sitemap-cache'
import type { SitemapSegment } from '@seo/types'
import { buildCatalogHref, buildNamedEntityHref } from '@utils/entity-route'
import { afterIdOf, pageCountOf, sliceRows, untilIdOf } from './paging'

/**
 * Row cap of a keyset read: the sitemap protocol maximum. A page is closed by
 * its boundary id, not by a row count, so rows inserted since the layout was
 * cached stay inside their page instead of pushing its last row out.
 */
const KEYSET_ROW_CAP = 50_000

type ToPath = (row: SitemapEntityRow) => string

const toUrls = (rows: SitemapEntityRow[], toPath: ToPath) =>
  rows.map((row) => ({ path: toPath(row) }))

const keysetSegment = (
  name: string,
  source: SitemapKeysetSource,
  toPath: ToPath
): SitemapSegment => {
  const layout = async () =>
    (
      await cachedValue(`${SITEMAP_CACHE_PREFIX}:layout:${name}`, () =>
        source.layout(SITEMAP_PAGE_SIZE)
      )
    ).value
  return {
    name,
    countPages: async () => pageCountOf(await layout()),
    getPage: async (page) => {
      const current = await layout()
      const after = afterIdOf(current, page)
      if (after === undefined) return []
      const until = untilIdOf(current, page)
      return toUrls(await source.after(after, KEYSET_ROW_CAP, until), toPath)
    },
  }
}

const listSegment = (
  name: string,
  source: SitemapListSource,
  toPath: ToPath
): SitemapSegment => {
  const rows = async () =>
    (
      await cachedValue(`${SITEMAP_CACHE_PREFIX}:rows:${name}`, () =>
        source.all()
      )
    ).value
  return {
    name,
    countPages: async () =>
      Math.max(1, Math.ceil((await rows()).length / SITEMAP_PAGE_SIZE)),
    getPage: async (page) =>
      toUrls(sliceRows(await rows(), page, SITEMAP_PAGE_SIZE), toPath),
  }
}

/** Segments for manga, characters, staff, studios, magazines, artists, music. */
export const ENTITY_SEGMENTS: SitemapSegment[] = [
  keysetSegment('manga', repo.manga, ({ id, name }) =>
    buildCatalogHref('manga', id, name)
  ),
  keysetSegment('character', repo.character, ({ id, name }) =>
    buildCharacterHref({ malId: id, name: name ?? '' })
  ),
  keysetSegment('staff', repo.staff, ({ id, name }) =>
    buildPersonHref({ malId: id, name: name ?? '' })
  ),
  listSegment('studio', repo.studio, ({ id, name }) =>
    buildNamedEntityHref('studio', id, name ?? '')
  ),
  listSegment('magazine', repo.magazine, ({ id, name }) =>
    buildNamedEntityHref('magazine', id, name ?? '')
  ),
  listSegment('artist', repo.artist, ({ id, name }) =>
    buildArtistTabHref({
      id,
      slug: buildArtistSlug(name ?? ''),
      tab: 'overview',
    })
  ),
  keysetSegment('music', repo.music, ({ id, name }) =>
    buildCatalogHref('music', id, name)
  ),
]
