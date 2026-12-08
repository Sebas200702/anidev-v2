/**
 * Data loaders for the anime detail-page showcase entries.
 *
 * @module domains/anime/showcase/loaders-details
 * @remarks
 * Mirrors what the detail page route loads: the primary details and full DTO
 * must succeed (otherwise the route falls back to the fixture), while a failed
 * secondary source becomes `null` — exactly how the page degrades (S4).
 */
import { animeDetailsFixture } from '@anime/fixtures'
import { animeService } from '@anime/services/anime'
import { loadAnimeDetailSections } from '@anime/utils/load-anime-detail-sections'
import type { AnimeDetailsProps } from '@anime/components/anime-details'
import type { ShowcaseLoadOptions, ShowcaseProps } from '@components/showcase'

/** Every prop of the detail-page composer for `?id=` (default: fixture id). */
const loadDetailPageProps = async ({
  recordId,
}: ShowcaseLoadOptions): Promise<AnimeDetailsProps | undefined> => {
  const malId = recordId ?? animeDetailsFixture.malId
  const [details, sections] = await Promise.all([
    animeService.getAnimeDetails(malId),
    loadAnimeDetailSections(malId),
  ])
  if (!details.value || !sections) return undefined
  return { details: details.value, ...sections }
}

/**
 * Builds a section loader from the detail-page load.
 *
 * @param select - Maps the page props to one component's props; returning
 * `undefined` (e.g. a failed source) makes the route use the fixture
 */
export const loadFromDetailPage =
  (select: (page: AnimeDetailsProps) => ShowcaseProps | undefined) =>
  async (options: ShowcaseLoadOptions) => {
    const page = await loadDetailPageProps(options)
    return page ? select(page) : undefined
  }

/** Showcase loader for the composer itself: every detail-page prop. */
export const loadDetailPage = loadFromDetailPage((page) => ({ ...page }))
