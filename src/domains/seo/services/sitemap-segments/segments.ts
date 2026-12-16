/**
 * Sitemap segments of the entity pages (overview URLs).
 *
 * @module domains/seo/services/sitemap-segments/segments
 * @remarks
 * Hrefs come from the same builders the pages and links use. No entity table
 * has an update timestamp, so entries carry no `<lastmod>`.
 */
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import {
  buildArtistSlug,
  buildArtistTabHref,
} from '@music/utils/artist-page-tab'
import { sitemapEntitiesRepository as repo } from '@seo/repositories/sitemap-entities'
import type { SitemapEntitySource } from '@seo/repositories/sitemap-entities'
import { SITEMAP_PAGE_SIZE } from '@seo/constants'
import type { SitemapSegment } from '@seo/types'
import { buildCatalogHref, buildNamedEntityHref } from '@utils/entity-route'

type Row = { id: number; name: string | null }

const entitySegment = (
  name: string,
  source: SitemapEntitySource,
  toPath: (row: Row) => string
): SitemapSegment => ({
  name,
  countPages: async () =>
    Math.max(1, Math.ceil((await source.count()) / SITEMAP_PAGE_SIZE)),
  getPage: async (page) =>
    (await source.page((page - 1) * SITEMAP_PAGE_SIZE, SITEMAP_PAGE_SIZE)).map(
      (row) => ({ path: toPath(row) })
    ),
})

/** Segments for manga, characters, staff, studios, magazines, artists, music. */
export const ENTITY_SEGMENTS: SitemapSegment[] = [
  entitySegment('manga', repo.manga, ({ id, name }) =>
    buildCatalogHref('manga', id, name)
  ),
  entitySegment('character', repo.character, ({ id, name }) =>
    buildCharacterHref({ malId: id, name: name ?? '' })
  ),
  entitySegment('staff', repo.staff, ({ id, name }) =>
    buildPersonHref({ malId: id, name: name ?? '' })
  ),
  entitySegment('studio', repo.studio, ({ id, name }) =>
    buildNamedEntityHref('studio', id, name ?? '')
  ),
  entitySegment('magazine', repo.magazine, ({ id, name }) =>
    buildNamedEntityHref('magazine', id, name ?? '')
  ),
  entitySegment('artist', repo.artist, ({ id, name }) =>
    buildArtistTabHref({
      id,
      slug: buildArtistSlug(name ?? ''),
      tab: 'overview',
    })
  ),
  entitySegment('music', repo.music, ({ id, name }) =>
    buildCatalogHref('music', id, name)
  ),
]
