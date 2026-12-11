/**
 * Maps the company picks (studio, magazine) to dossier entries.
 *
 * @module domains/search/services/home-trending/mapper-companies
 */
import type {
  TrendingMagazineRow,
  TrendingStudioRow,
} from '@search/repositories/home-trending'
import {
  buildAnimePosterUrl,
  buildMangaCoverUrl,
} from '@search/mappers/search-preview/helpers'
import { toProducerLogoUrl } from '@search/mappers/studio-card'
import {
  HOME_TRENDING_IN_TOP_LABEL,
  HOME_TRENDING_SERIES_IN_TOP_LABEL,
  HOME_TRENDING_TITLES_SEPARATOR,
  HOME_TRENDING_UNKNOWN_DATE,
} from './constants'
import { field, searchHref } from './helpers'
import type { TrendingEntry } from './types'

/** The studio pick; links the anime search filtered by the studio. */
export const mapStudioEntry = (row: TrendingStudioRow): TrendingEntry => ({
  kind: 'studio',
  title: row.title,
  altTitle:
    row.works.map((work) => work.title).join(HOME_TRENDING_TITLES_SEPARATOR) ||
    undefined,
  href: searchHref('anime', { producer: [row.malId] }),
  logoUrl: toProducerLogoUrl(row.malId, row.hasLogo) ?? undefined,
  workUrls: row.works.map((work) => buildAnimePosterUrl(work.malId, 'small')),
  metric: { label: HOME_TRENDING_IN_TOP_LABEL, value: String(row.inTop) },
  fields: [
    ...field(
      'Founded',
      row.established === HOME_TRENDING_UNKNOWN_DATE ? null : row.established
    ),
    ...field('Flagship', row.works[0]?.title),
    ...field('Titles', row.titles),
    ...field(HOME_TRENDING_IN_TOP_LABEL, row.inTop),
  ],
})

/**
 * The magazine pick; links the manga search filtered by the magazine when
 * its id is known, else a magazine search by name. No logo: producer ids
 * collide between studios and magazines.
 */
export const mapMagazineEntry = (row: TrendingMagazineRow): TrendingEntry => ({
  kind: 'magazine',
  title: row.title,
  altTitle:
    row.works.map((work) => work.title).join(HOME_TRENDING_TITLES_SEPARATOR) ||
    undefined,
  href: row.magazineId
    ? searchHref('manga', { magazine: [row.magazineId] })
    : searchHref('magazines', { q: row.title }),
  workUrls: row.works.map((work) => buildMangaCoverUrl(work.malId, 'small')),
  metric: { label: HOME_TRENDING_IN_TOP_LABEL, value: String(row.inTop) },
  fields: [
    ...field(HOME_TRENDING_SERIES_IN_TOP_LABEL, row.inTop),
    ...field('Series', row.series),
    ...field('Flagship', row.works[0]?.title),
  ],
})
