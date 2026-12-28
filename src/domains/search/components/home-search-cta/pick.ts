/**
 * The title the home closing CTA shows.
 *
 * @module domains/search/components/home-search-cta/pick
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { HomeSection } from '@search/services/home-sections'
import type { HomeSearchPick } from './types'

/**
 * The first featured anime of the page that has a banner.
 *
 * @remarks Reuses what the sections already loaded, so the CTA costs no query
 * and keeps the safety floor of those sections.
 * @param sections - The home sections of this request
 */
export const pickHomeSearchPick = (
  sections: readonly HomeSection[]
): HomeSearchPick | undefined => {
  for (const section of sections) {
    if (section.group !== 'spotlight' && section.group !== 'banner') continue
    const { malId, title, type, year, href, bannerImage } = section.feature
    if (!bannerImage) continue
    return {
      title,
      meta: [type, year].filter(Boolean).join(' · '),
      href,
      bannerUrl: bannerImage,
      posterUrl: buildMediaUrl({
        entity: 'anime',
        entity_id: malId,
        type: 'poster',
        size: 'large',
        source: 'myanimelist',
      }),
    }
  }
  return undefined
}
