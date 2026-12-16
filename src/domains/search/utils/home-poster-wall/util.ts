/**
 * Picks the posters of the home search CTA from the sections already drawn.
 *
 * @module domains/search/utils/home-poster-wall/util
 */
import type { HomeSection } from '@search/services/home-sections'
import type { HomePoster } from './types'

/**
 * Anime posters of the page's shelves, first shelf first, one per anime.
 *
 * @remarks Reuses what the shelves already loaded, so the CTA costs no query.
 * @param sections - The home sections of this request
 * @param count - Posters wanted at most
 * @returns Up to `count` posters (fewer when the shelves hold fewer)
 * @example
 * ```typescript
 * const posters = pickHomePosterWall(sections, 8)
 * ```
 */
export const pickHomePosterWall = (
  sections: readonly HomeSection[],
  count: number
): HomePoster[] => {
  const seen = new Set<number>()
  const posters: HomePoster[] = []
  for (const section of sections) {
    if (section.group !== 'shelf' || section.shelf.kind !== 'anime') continue
    for (const { malId, title, imageUrl } of section.shelf.items) {
      if (posters.length === count) return posters
      if (seen.has(malId) || !imageUrl) continue
      seen.add(malId)
      posters.push({ title, imageUrl })
    }
  }
  return posters
}
