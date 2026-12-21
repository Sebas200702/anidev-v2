/**
 * schema.org `ComicSeries` node of a manga.
 *
 * @module domains/seo/utils/json-ld/manga/util
 * @remarks
 * Google's `Book` markup targets purchasable editions (ISBN, offers); a manga
 * series is a `CreativeWorkSeries`, whose comic subtype is `ComicSeries`.
 */
import { buildAggregateRating } from '@seo/utils/json-ld/anime'
import {
  absoluteUrl,
  type JsonLdLink,
  type JsonLdNode,
  pruneJsonLd,
  toIsoDate,
  uniqueNames,
} from '@seo/utils/json-ld/shared'

/** Input of {@link buildMangaJsonLd}. */
export interface MangaJsonLdInput {
  baseUrl: string
  url: string
  title: string
  alternateNames?: readonly string[]
  description?: string
  imagePath?: string | null
  publishedFrom?: string | null
  publishedTo?: string | null
  genres: readonly string[]
  /** Story and art credits, linked to their staff pages. */
  authors: readonly JsonLdLink[]
  publishers?: readonly string[]
  score?: number | null
  scoredBy?: number | null
}

/** `ComicSeries` node; empty fields are omitted. */
export const buildMangaJsonLd = (input: MangaJsonLdInput): JsonLdNode => {
  const { baseUrl } = input
  return pruneJsonLd({
    '@type': 'ComicSeries',
    name: input.title,
    alternateName: uniqueNames(input.title, input.alternateNames),
    description: input.description,
    image: absoluteUrl(baseUrl, input.imagePath),
    url: absoluteUrl(baseUrl, input.url),
    startDate: toIsoDate(input.publishedFrom),
    endDate: toIsoDate(input.publishedTo),
    genre: [...input.genres],
    author: input.authors.map(({ name, path }) => ({
      '@type': 'Person',
      name,
      url: absoluteUrl(baseUrl, path),
    })),
    publisher: (input.publishers ?? []).map((name) => ({
      '@type': 'Organization',
      name,
    })),
    aggregateRating: buildAggregateRating(input.score, input.scoredBy),
  })
}
