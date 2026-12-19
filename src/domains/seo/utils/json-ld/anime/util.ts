/**
 * schema.org `TVSeries` / `Movie` node of an anime.
 *
 * @module domains/seo/utils/json-ld/anime/util
 */
import {
  absoluteUrl,
  type JsonLdLink,
  type JsonLdNode,
  pruneJsonLd,
  toIsoDate,
  uniqueNames,
} from '@seo/utils/json-ld/shared'

/** Input of {@link buildAnimeJsonLd}. */
export interface AnimeJsonLdInput {
  baseUrl: string
  /** Canonical page path. */
  url: string
  title: string
  alternateNames?: readonly string[]
  description?: string
  imagePath?: string | null
  /** `full.type`; `Movie` becomes a schema.org `Movie`, the rest `TVSeries`. */
  format: string
  airedFrom?: string | null
  episodes?: number | null
  genres: readonly string[]
  score?: number | null
  scoredBy?: number | null
  /** Studios credited on the anime. */
  studios: readonly JsonLdLink[]
}

/** Rating node, only when a score and a vote count both exist. */
export const buildAggregateRating = (
  score: number | null | undefined,
  count: number | null | undefined
) =>
  score && count && count > 0
    ? {
        '@type': 'AggregateRating',
        ratingValue: score,
        bestRating: 10,
        ratingCount: count,
      }
    : undefined

/** `TVSeries` (anime TV/ONA/OVA/…) or `Movie` node; empty fields are omitted. */
export const buildAnimeJsonLd = (input: AnimeJsonLdInput): JsonLdNode => {
  const { baseUrl } = input
  const isMovie = input.format === 'Movie'
  const date = toIsoDate(input.airedFrom)
  return pruneJsonLd({
    '@type': isMovie ? 'Movie' : 'TVSeries',
    name: input.title,
    alternateName: uniqueNames(input.title, input.alternateNames),
    description: input.description,
    image: absoluteUrl(baseUrl, input.imagePath),
    url: absoluteUrl(baseUrl, input.url),
    ...(isMovie ? { datePublished: date } : { startDate: date }),
    numberOfEpisodes:
      !isMovie && input.episodes && input.episodes > 0
        ? input.episodes
        : undefined,
    genre: [...input.genres],
    aggregateRating: buildAggregateRating(input.score, input.scoredBy),
    productionCompany: input.studios.map(({ name, path }) => ({
      '@type': 'Organization',
      name,
      url: absoluteUrl(baseUrl, path),
    })),
  })
}
