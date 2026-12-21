/**
 * schema.org `BreadcrumbList` of an entity page or tab.
 *
 * @module domains/seo/utils/json-ld/breadcrumb/util
 */
import { buildSearchPath } from '@search/utils/search-url'
import {
  absoluteUrl,
  type JsonLdLink,
  type JsonLdNode,
  pruneJsonLd,
} from '@seo/utils/json-ld/shared'

/** Entity sections that have a breadcrumb listing level. */
export type BreadcrumbSection =
  | 'anime'
  | 'manga'
  | 'character'
  | 'staff'
  | 'studio'
  | 'magazine'
  | 'artist'
  | 'music'

/** Label and search listing of each section (its browse page). */
const SECTION_LISTINGS = {
  anime: { name: 'Anime', type: 'anime' },
  manga: { name: 'Manga', type: 'manga' },
  character: { name: 'Characters', type: 'characters' },
  staff: { name: 'Staff', type: 'staff' },
  studio: { name: 'Studios', type: 'studios' },
  magazine: { name: 'Magazines', type: 'magazines' },
  artist: { name: 'Artists', type: 'artists' },
  music: { name: 'Music', type: 'music' },
} as const

/** Input of {@link buildBreadcrumbJsonLd}. */
export interface BreadcrumbJsonLdInput {
  baseUrl: string
  items: readonly JsonLdLink[]
}

/** `BreadcrumbList` with 1-based positions and absolute item URLs. */
export const buildBreadcrumbJsonLd = ({
  baseUrl,
  items,
}: BreadcrumbJsonLdInput): JsonLdNode =>
  pruneJsonLd({
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absoluteUrl(baseUrl, path),
    })),
  })

/** Input of {@link buildEntityBreadcrumb}. */
export interface EntityBreadcrumbInput {
  baseUrl: string
  section: BreadcrumbSection
  entity: JsonLdLink
  /** Tab crumb; omit on the overview. */
  tab?: JsonLdLink
}

/** Home > Section > Entity [> Tab]. */
export const buildEntityBreadcrumb = ({
  baseUrl,
  section,
  entity,
  tab,
}: EntityBreadcrumbInput): JsonLdNode => {
  const listing = SECTION_LISTINGS[section]
  return buildBreadcrumbJsonLd({
    baseUrl,
    items: [
      { name: 'Home', path: '/' },
      {
        name: listing.name,
        path: buildSearchPath({
          type: listing.type,
          genre: [],
          status: [],
          format: [],
          page: 1,
        }),
      },
      entity,
      ...(tab ? [tab] : []),
    ],
  })
}
