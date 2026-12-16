/**
 * JSON-LD graph of the anime page and its tabs.
 *
 * @module domains/anime/utils/page-meta/json-ld
 */
import type { AnimeFullDetails } from '@anime/types'
import {
  type AnimeDetailTab,
  buildAnimeTabHref,
} from '@anime/utils/anime-detail-tab'
import {
  buildAnimeJsonLd,
  buildEntityBreadcrumb,
  buildJsonLdGraph,
} from '@seo/utils/json-ld'
import { getOgTabLabel } from '@seo/utils/og-image/tab-label'
import { buildNamedEntityHref } from '@utils/entity-route'
import { buildAnimeDescription } from './util'

/** Input of {@link buildAnimePageJsonLd}. */
export interface AnimePageJsonLdInput {
  baseUrl: string
  anime: {
    malId: number
    title: string
    slug: string
    synopsis: string
    imageUrl: string
    genres: string[]
  }
  full: AnimeFullDetails
  tab: AnimeDetailTab
}

/** `TVSeries`/`Movie` + `BreadcrumbList` of an anime page or tab. */
export const buildAnimePageJsonLd = ({
  baseUrl,
  anime,
  full,
  tab,
}: AnimePageJsonLdInput) => {
  const target = { malId: anime.malId, slug: anime.slug }
  const path = buildAnimeTabHref({ ...target, tab: 'overview' })
  const tabLabel = tab === 'overview' ? undefined : getOgTabLabel('anime', tab)
  return buildJsonLdGraph([
    buildAnimeJsonLd({
      baseUrl,
      url: path,
      title: anime.title,
      alternateNames: full.titles
        .filter(({ type }) => type !== 'main')
        .map(({ title }) => title),
      description: buildAnimeDescription(anime),
      imagePath: anime.imageUrl,
      format: full.type,
      airedFrom: full.airedFrom,
      episodes: full.episodes,
      genres: anime.genres,
      score: full.score,
      scoredBy: full.scoredBy,
      studios: full.producers
        .filter(({ role }) => role === 'studio')
        .map(({ name, malId }) => ({
          name,
          path: buildNamedEntityHref('studio', malId, name),
        })),
    }),
    buildEntityBreadcrumb({
      baseUrl,
      section: 'anime',
      entity: { name: anime.title, path },
      tab: tabLabel
        ? { name: tabLabel, path: buildAnimeTabHref({ ...target, tab }) }
        : undefined,
    }),
  ])
}
