/**
 * JSON-LD graph of the manga page and its tabs.
 *
 * @module domains/manga/utils/page-meta/json-ld
 */
import type { MangaFullDetails } from '@manga/types'
import { buildPersonHref } from '@people/utils/people-href'
import { getOgTabLabel } from '@seo/utils/og-image/tab-label'
import {
  buildEntityBreadcrumb,
  buildJsonLdGraph,
  buildMangaJsonLd,
} from '@seo/utils/json-ld'
import { buildEntityHref } from '@utils/entity-route'
import { buildMangaDescription } from './util'

/** Staff roles that make someone an author (story and/or art). */
const AUTHOR_ROLE = /\b(story|art)\b/i

/** Input of {@link buildMangaPageJsonLd}. */
export interface MangaPageJsonLdInput {
  baseUrl: string
  manga: MangaFullDetails
  tab: string
}

/** `ComicSeries` + `BreadcrumbList` of a manga page or tab. */
export const buildMangaPageJsonLd = ({
  baseUrl,
  manga,
  tab,
}: MangaPageJsonLdInput) => {
  const target = {
    section: 'manga' as const,
    malId: manga.malId,
    slug: manga.slug,
  }
  const path = buildEntityHref(target)
  const tabLabel = tab === 'overview' ? undefined : getOgTabLabel('manga', tab)
  return buildJsonLdGraph([
    buildMangaJsonLd({
      baseUrl,
      url: path,
      title: manga.title,
      alternateNames: manga.titles
        .filter(({ type }) => type !== 'main')
        .map(({ title }) => title),
      description: buildMangaDescription(manga),
      imagePath: manga.imageUrl,
      publishedFrom: manga.publishedFrom,
      publishedTo: manga.publishedTo,
      genres: manga.genres.map(({ name }) => name),
      authors: manga.staff
        .filter(({ role }) => AUTHOR_ROLE.test(role))
        .map(({ staffId, name }) => ({
          name,
          path: buildPersonHref({ malId: staffId, name }),
        })),
      publishers: manga.publishers.map(({ name }) => name),
      score: manga.score,
      scoredBy: manga.scoredBy,
    }),
    buildEntityBreadcrumb({
      baseUrl,
      section: 'manga',
      entity: { name: manga.title, path },
      tab: tabLabel
        ? { name: tabLabel, path: buildEntityHref(target, tab) }
        : undefined,
    }),
  ])
}
