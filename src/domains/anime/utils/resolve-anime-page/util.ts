/**
 * Shared SSR loader and canonical-URL resolver for `/anime/[malId]` pages.
 *
 * @module domains/anime/utils/resolve-anime-page/util
 */
import { animeService } from '@anime/services/anime'
import type { AnimeDetails } from '@anime/types'
import {
  type AnimeDetailTab,
  buildAnimeTabHref,
  DEFAULT_ANIME_DETAIL_TAB,
  parseAnimeDetailTab,
} from '@anime/utils/anime-detail-tab'
import { parseMalId } from '@anime/utils/parse-mal-id'
import { InfraError } from '@shared/errors/app-error'

/** Discriminated SSR outcome for the `/anime/[malId]/…` pages. */
export type AnimePageResolution =
  | { kind: 'ok'; anime: AnimeDetails; tab: AnimeDetailTab }
  | { kind: 'redirect'; location: string }
  | { kind: 'not-found' }
  | { kind: 'degraded' }

/**
 * Validates `malId` (and `tab`), loads the anime details, and resolves
 * whether the page should render, permanently redirect to the canonical URL,
 * 404, or degrade to 503.
 *
 * @param params - Raw route params (`malId`, optional `slug` and `tab`)
 * @returns Discriminated resolution for the Astro page frontmatter
 *
 * @remarks
 * A stale slug redirects to the canonical slug keeping the tab; an explicit
 * `overview` segment redirects to the bare URL; an unknown tab is a 404.
 */
export const resolveAnimePage = async ({
  malId: rawMalId,
  slug,
  tab: rawTab,
}: {
  malId: string | undefined
  slug?: string
  tab?: string
}): Promise<AnimePageResolution> => {
  const malId = parseMalId(rawMalId)
  if (malId === undefined) return { kind: 'not-found' }
  const tab =
    rawTab === undefined
      ? DEFAULT_ANIME_DETAIL_TAB
      : parseAnimeDetailTab(rawTab)
  if (tab === undefined) return { kind: 'not-found' }

  let anime: AnimeDetails | null = null
  try {
    const result = await animeService.getAnimeDetails(malId)
    anime = result.value
  } catch (error) {
    if (error instanceof InfraError) return { kind: 'degraded' }
    return { kind: 'not-found' }
  }

  if (!anime?.slug) return { kind: 'not-found' }

  const isExplicitOverview = rawTab === DEFAULT_ANIME_DETAIL_TAB
  if (slug !== anime.slug || isExplicitOverview) {
    const target = { malId: anime.malId, slug: anime.slug }
    return { kind: 'redirect', location: buildAnimeTabHref({ ...target, tab }) }
  }

  return { kind: 'ok', anime, tab }
}
