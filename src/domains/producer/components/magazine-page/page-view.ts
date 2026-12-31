/**
 * Links, rows and gallery props the magazine page derives from its data.
 *
 * @module domains/producer/components/magazine-page/page-view
 */
import { getMediaSectionProps } from '@people/components/media-section'
import { getMagazineLogo } from '@producer/utils/magazine-logo'
import { MAGAZINE_PAGE_SECTION } from '@producer/utils/magazine-page'
import { mapMangaListRows } from '@search/mappers/search-result-row'
import { buildEntityHref } from '@utils/entity-route'
import type { MagazinePageProps } from './types'

/** View data of one tab of the magazine page. */
export const buildMagazinePageView = (
  page: MagazinePageProps['page'],
  tab: MagazinePageProps['tab']
) => {
  const target = {
    section: MAGAZINE_PAGE_SECTION,
    malId: page.malId,
    slug: page.slug,
  }
  return {
    seriesPath: buildEntityHref(target, 'series'),
    popularRows: mapMangaListRows(page.popular),
    // Matches the bundled logo only, also as the fallback of a stored one.
    treatment: getMagazineLogo(page.name)?.treatment,
    gallery: getMediaSectionProps(
      tab,
      page.media,
      buildEntityHref(target, 'media')
    ),
  }
}
