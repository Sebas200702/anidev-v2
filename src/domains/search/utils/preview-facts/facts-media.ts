/**
 * Facts of the media previews: anime, manga and music.
 *
 * @module domains/search/utils/preview-facts/facts-media
 */
import {
  QUICK_SEARCH_PREVIEW_EPISODES,
  QUICK_SEARCH_PREVIEW_SEASON,
  QUICK_SEARCH_PREVIEW_SONG_TYPES,
} from './constants'
import {
  premierePrecision,
  unconfirmedPremiereLabel,
} from '@utils/premiere-date'
import {
  findMeta,
  formatDuration,
  formatMonthYear,
  formatRange,
  formatSpan,
  getMetaParts,
  shortName,
  toSentenceCase,
} from './format'
import type { PreviewOf } from './types'
import type { QuickSearchRow, QuickSearchType } from '@search/utils/search-rows'

type Fact = [string, string | number | undefined]

/** Facts of one catalog, from the row and (once loaded) its extras. */
export type Facts<Type extends QuickSearchType> = (
  row: QuickSearchRow,
  preview?: PreviewOf<Type>
) => Fact[]

/** Finished runs never read as open-ended (`Sep ’20`, not `Sep ’20 →`). */
const rangeOf = (row: QuickSearchRow) =>
  /finish|discontinu|cancel/i.test(row.status ?? '') ? formatSpan : formatRange

/** The airing run, without a day or month nobody has confirmed. */
const airedOf = (row: QuickSearchRow, preview?: PreviewOf<'anime'>) => {
  const { airedFrom, airedTo, broadcastDay } = preview ?? {}
  const precision = premierePrecision({
    airedFrom: airedFrom ?? null,
    status: row.status,
    broadcastDay,
  })
  const start = unconfirmedPremiereLabel(airedFrom, precision)
  // A run that ends the day it starts (a movie) is printed once.
  if (start) {
    const end = airedTo === airedFrom ? undefined : formatMonthYear(airedTo)
    return end ? `${start} → ${end}` : start
  }
  if (airedFrom && airedFrom === airedTo) return formatMonthYear(airedFrom)
  return rangeOf(row)(airedFrom, airedTo)
}

export const animeFacts: Facts<'anime'> = (row, preview) => {
  const [format, ...rest] = getMetaParts(row)
  const season = rest.find((part) => QUICK_SEARCH_PREVIEW_SEASON.test(part))
  const year = rest.find((part) => /^\d{4}$/.test(part))
  const episodes = findMeta(row, QUICK_SEARCH_PREVIEW_EPISODES)
  const studio = rest.find(
    (part) =>
      part !== season &&
      part !== year &&
      !QUICK_SEARCH_PREVIEW_EPISODES.test(part)
  )
  const duration = formatDuration(preview?.duration)
  return [
    season ? ['Season', toSentenceCase(season)] : ['Format', format],
    ['Episodes', episodes && duration ? `${episodes} × ${duration}` : episodes],
    ['Studio', studio],
    ['Aired', airedOf(row, preview)],
  ]
}

export const mangaFacts: Facts<'manga'> = (row, preview) => {
  const [format, ...rest] = getMetaParts(row)
  const year = rest.find((part) => /^\d{4}$/.test(part))
  const length = [findMeta(row, /^(\d+ VOL)$/), findMeta(row, /^(\d+ CH)$/)]
    .filter(Boolean)
    .map((part) => part?.toLowerCase())
  return [
    ['Format', [toSentenceCase(format), year].filter(Boolean).join(' · ')],
    ['Length', length.join(' · ')],
    ['Authors', preview?.authors.map(shortName).join(' · ')],
    ['Published', rangeOf(row)(preview?.publishedFrom, preview?.publishedTo)],
  ]
}

export const musicFacts: Facts<'music'> = (row, preview) => [
  ['Type', QUICK_SEARCH_PREVIEW_SONG_TYPES[row.badge ?? '']],
  preview?.episodes ? ['Episodes', preview.episodes] : ['Anime', row.meta],
]
