/**
 * Canonical slug URLs for the entities whose pages redirect a bare id.
 *
 * @module shared/utils/entity-route/catalog-href
 * @remarks
 * `/anime/:malId` and `/manga/:malId` 301 to `/…/:malId/:slug`; linking the
 * canonical URL up front saves the click a round trip. The slug rule must
 * stay the one the detail mappers use (`normalizeString` of the romaji title).
 */
import { normalizeString } from '@utils/string'
import { buildEntityHref, buildEntitySlug } from './util'

/** Sections whose slug comes from the title (romaji for anime and manga). */
export type CatalogSection = 'anime' | 'manga' | 'music'

/** Slug of an anime, manga or song title, as its detail page computes it. */
export const buildCatalogSlug = (title: string): string =>
  normalizeString({ string: title, separator: '-', toLowerCase: true })

/**
 * Canonical detail URL of an anime, manga or song.
 *
 * @returns `/manga/2/berserk` (`/music/5002/gurenge` for a song), or the bare `/manga/2` when the title yields
 * no slug (the page then resolves it).
 */
export const buildCatalogHref = (
  section: CatalogSection,
  malId: number,
  title: string | null | undefined
): string => {
  const slug = buildCatalogSlug(title ?? '')
  return slug
    ? `/${section}/${malId}/${encodeURIComponent(slug)}`
    : `/${section}/${malId}`
}

/** Canonical overview URL of a studio or magazine from its name. */
export const buildNamedEntityHref = (
  section: 'studio' | 'magazine',
  malId: number,
  name: string
): string => buildEntityHref({ section, malId, slug: buildEntitySlug(name) })
