/**
 * Shared SSR loader and canonical-URL resolver for `/artist/[id]` pages.
 *
 * @module domains/music/utils/resolve-artist-page/util
 */
import { parseMalId } from '@anime/utils/parse-mal-id'
import { artistDetailService } from '@music/services/artist-detail'
import type { ArtistDetail } from '@music/types'
import {
  type ArtistTab,
  buildArtistSlug,
  buildArtistTabHref,
  DEFAULT_ARTIST_TAB,
  parseArtistTab,
} from '@music/utils/artist-page-tab'
import { DomainError, InfraError } from '@shared/errors/app-error'

/** Discriminated SSR outcome for the `/artist/[id]/…` pages. */
export type ArtistPageResolution =
  | { kind: 'ok'; artist: ArtistDetail; slug: string; tab: ArtistTab }
  | { kind: 'redirect'; location: string }
  | { kind: 'not-found' }
  | { kind: 'degraded' }

/**
 * Validates `id` (and `tab`), loads the artist and resolves whether the page
 * should render, permanently redirect to the canonical URL, 404, or degrade
 * to 503.
 *
 * @param params - Raw route params (`id`, optional `slug` and `tab`)
 * @returns Discriminated resolution for the Astro page frontmatter
 *
 * @remarks
 * A merged duplicate redirects to the same tab of the kept artist; a stale
 * slug redirects to the canonical slug keeping the tab; an explicit
 * `overview` segment redirects to the bare URL; an unknown tab or an unknown
 * artist is a 404; an infra failure is `degraded`.
 */
export const resolveArtistPage = async ({
  id: rawId,
  slug,
  tab: rawTab,
}: {
  id: string | undefined
  slug?: string
  tab?: string
}): Promise<ArtistPageResolution> => {
  const id = parseMalId(rawId)
  if (id === undefined) return { kind: 'not-found' }
  const tab = rawTab === undefined ? DEFAULT_ARTIST_TAB : parseArtistTab(rawTab)
  if (tab === undefined) return { kind: 'not-found' }

  let artist: ArtistDetail
  try {
    artist = (await artistDetailService.getDetail(id)).value
  } catch (error) {
    if (error instanceof InfraError) return { kind: 'degraded' }
    if (error instanceof DomainError) return { kind: 'not-found' }
    throw error
  }

  const canonicalSlug = buildArtistSlug(artist.name)
  const isExplicitOverview = rawTab === DEFAULT_ARTIST_TAB
  // A merged duplicate loads as the kept artist, often under the same slug.
  if (artist.id !== id || slug !== canonicalSlug || isExplicitOverview) {
    return {
      kind: 'redirect',
      location: buildArtistTabHref({
        id: artist.id,
        slug: canonicalSlug,
        tab,
      }),
    }
  }
  return { kind: 'ok', artist, slug: canonicalSlug, tab }
}
