/**
 * Data loaders for the anime detail-page showcase entries.
 *
 * @module domains/anime/showcase/loaders-details
 * @remarks
 * Mirrors what the detail page route loads: the primary details and full DTO
 * must succeed (otherwise the route falls back to the fixture), while a failed
 * secondary source becomes `null` — exactly how the page degrades (S4).
 */
import { ANIME_MEDIA_PAGE_MAX_LIMIT } from '@anime/constants'
import { animeDetailsFixture } from '@anime/fixtures'
import { animeService } from '@anime/services/anime'
import { animeCharacterService } from '@anime/services/anime-characters'
import { animeFullService } from '@anime/services/anime-full'
import { animeMediaService } from '@anime/services/anime-media'
import { animeStaffService } from '@anime/services/anime-staff'
import type { AnimeDetailsProps } from '@anime/components/anime-details'
import type { ShowcaseLoadOptions, ShowcaseProps } from '@components/showcase'

const valueOrNull = <T>(result: PromiseSettledResult<{ value: T }>) =>
  result.status === 'fulfilled' ? result.value.value : null

/** Every prop of the detail-page composer for `?id=` (default: fixture id). */
const loadDetailPageProps = async ({
  recordId,
}: ShowcaseLoadOptions): Promise<AnimeDetailsProps | undefined> => {
  const malId = recordId ?? animeDetailsFixture.malId
  // allSettled never rejects, so starting it first cannot leak a rejection.
  const secondary = Promise.allSettled([
    animeCharacterService.getAnimeCharacters(malId),
    animeStaffService.getAnimeStaff(malId),
    animeMediaService.getMediaPage({
      malId,
      page: 1,
      limit: ANIME_MEDIA_PAGE_MAX_LIMIT,
    }),
  ])
  const [details, full] = await Promise.all([
    animeService.getAnimeDetails(malId),
    animeFullService.getAnimeFullByMalId(malId),
  ])
  const [characters, staff, media] = await secondary
  if (!details.value) return undefined

  return {
    details: details.value,
    full: full.value,
    characters: valueOrNull(characters),
    staff: valueOrNull(staff),
    media: valueOrNull(media)?.list ?? null,
  }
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
