/**
 * Shared SSR loader and canonical-URL resolver for `/anime/[malId]` pages.
 *
 * @module domains/anime/utils/resolve-anime-page/util
 */
import { animeService } from '@anime/services/anime'
import type { AnimeDetails } from '@anime/types'
import { parseMalId } from '@anime/utils/parse-mal-id'
import { InfraError } from '@shared/errors/app-error'

/** Discriminated SSR outcome for `/anime/[malId]` and `/anime/[malId]/[slug]`. */
export type AnimePageResolution =
  | { kind: 'ok'; anime: AnimeDetails }
  | { kind: 'redirect'; location: string }
  | { kind: 'not-found' }
  | { kind: 'degraded' }

/**
 * Validates `malId`, loads the anime details, and resolves whether the page
 * should render, permanently redirect to the canonical slug, 404, or degrade
 * to 503.
 *
 * @param params - Raw route params (`malId` and optional `slug`)
 * @returns Discriminated resolution for the Astro page frontmatter
 */
export const resolveAnimePage = async ({
  malId: rawMalId,
  slug,
}: {
  malId: string | undefined
  slug?: string | undefined
}): Promise<AnimePageResolution> => {
  const malId = parseMalId(rawMalId)
  if (malId === undefined) return { kind: 'not-found' }

  let anime: AnimeDetails | null = null
  try {
    const result = await animeService.getAnimeDetails(malId)
    anime = result.value
  } catch (error) {
    if (error instanceof InfraError) return { kind: 'degraded' }
    return { kind: 'not-found' }
  }

  if (!anime?.slug) return { kind: 'not-found' }

  if (slug !== anime.slug) {
    return { kind: 'redirect', location: `/anime/${anime.malId}/${anime.slug}` }
  }

  return { kind: 'ok', anime }
}
