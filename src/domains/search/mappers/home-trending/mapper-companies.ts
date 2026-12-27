/**
 * Maps the company picks (studio, magazine) to dossier entries.
 *
 * @module domains/search/mappers/home-trending/mapper-companies
 */
import type { TrendingMagazineRow, TrendingStudioRow } from '@search/types'
import {
  buildAnimePosterUrl,
  buildMangaCoverUrl,
} from '@search/mappers/search-preview'
import {
  toMagazineLogoUrl,
  toProducerLogoUrl,
} from '@search/mappers/studio-card'
import {
  HOME_TRENDING_IN_TOP_LABEL,
  HOME_TRENDING_SERIES_IN_TOP_LABEL,
  HOME_TRENDING_TITLES_SEPARATOR,
  HOME_TRENDING_UNKNOWN_DATE,
} from './constants'
import { createField, buildSearchHref } from './helpers'
import type { TrendingEntry } from './types'

/** The studio pick; links the anime search filtered by the studio. */
export const mapStudioEntry = (row: TrendingStudioRow): TrendingEntry => {
  const { malId, title } = row
  return {
    kind: 'studio',
    title,
    altTitle:
      row.works
        .map((work) => work.title)
        .join(HOME_TRENDING_TITLES_SEPARATOR) || undefined,
    href: buildSearchHref('anime', { producer: [malId] }),
    logoUrl: toProducerLogoUrl(malId, row.hasLogo) ?? undefined,
    workUrls: row.works.map((work) => buildAnimePosterUrl(work.malId, 'small')),
    metric: { label: HOME_TRENDING_IN_TOP_LABEL, value: String(row.inTop) },
    fields: [
      ...createField(
        'Founded',
        row.established === HOME_TRENDING_UNKNOWN_DATE ? null : row.established
      ),
      ...createField('Flagship', row.works[0]?.title),
      ...createField('Titles', row.titles),
      ...createField(HOME_TRENDING_IN_TOP_LABEL, row.inTop),
    ],
  }
}

/**
 * The magazine pick; links the manga search filtered by the magazine when
 * its id is known, else a magazine search by name. No logo: producer ids
 * collide between studios and magazines.
 */
export const mapMagazineEntry = (row: TrendingMagazineRow): TrendingEntry => {
  const { title } = row
  return {
    kind: 'magazine',
    title,
    altTitle:
      row.works
        .map((work) => work.title)
        .join(HOME_TRENDING_TITLES_SEPARATOR) || undefined,
    href: row.magazineId
      ? buildSearchHref('manga', { magazine: [row.magazineId] })
      : buildSearchHref('magazines', { q: title }),
    logoUrl:
      (row.magazineId &&
        toMagazineLogoUrl(row.magazineId, row.hasLogo === true)) ||
      undefined,
    workUrls: row.works.map((work) => buildMangaCoverUrl(work.malId, 'small')),
    metric: { label: HOME_TRENDING_IN_TOP_LABEL, value: String(row.inTop) },
    fields: [
      ...createField(HOME_TRENDING_SERIES_IN_TOP_LABEL, row.inTop),
      ...createField('Series', row.series),
      ...createField('Flagship', row.works[0]?.title),
    ],
  }
}
