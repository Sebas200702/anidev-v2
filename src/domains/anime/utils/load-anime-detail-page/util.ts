/**
 * SSR loader of the anime detail page: resolution plus its sections.
 *
 * @module domains/anime/utils/load-anime-detail-page/util
 */
import { parseAnimeTimelineOrder } from '@anime/utils/anime-timeline-order'
import { loadAnimeDetailSections } from '@anime/utils/load-anime-detail-sections'
import { resolveAnimePage } from '@anime/utils/resolve-anime-page'

/**
 * Resolves the route, then loads the sections of a page that renders.
 *
 * @param params - Raw route params (`malId`, `slug`, `tab`)
 * @param order - Raw `?order=` value of the timeline
 * @returns The resolution and the sections (`null` unless it is `ok`)
 *
 * @remarks
 * The full aggregate carries the page metadata: without it, degrade to 503.
 */
export const loadAnimeDetailPage = async (
  params: Parameters<typeof resolveAnimePage>[0],
  order: string | null,
  episodesPage = 1,
  episodesSize?: number
) => {
  const resolved = await resolveAnimePage(params)
  const episodesOrder = order === 'newest' ? order : undefined
  const sections =
    resolved.kind === 'ok'
      ? await loadAnimeDetailSections(
          resolved.anime.malId,
          parseAnimeTimelineOrder(order),
          undefined,
          episodesPage,
          episodesOrder,
          episodesSize
        )
      : null
  const resolution =
    resolved.kind === 'ok' && !sections
      ? { kind: 'degraded' as const }
      : resolved
  return { resolution, sections }
}
