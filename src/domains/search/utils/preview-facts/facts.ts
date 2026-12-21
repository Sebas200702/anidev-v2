/**
 * Facts grid of the quick-search preview panel.
 *
 * @module domains/search/utils/preview-facts/facts
 * @remarks
 * Pure: each catalog reads what the row already has, then fills the gaps
 * from the preview extras once they load. A missing fact drops its cell.
 */
import { QUICK_SEARCH_PREVIEW_FACT_LIMIT } from './constants'
import { animeFacts, type Facts, mangaFacts, musicFacts } from './facts-media'
import {
  findMeta,
  flipName,
  formatFullDate,
  getAge,
  toSentenceCase,
} from './format'
import type { PreviewOf, QuickSearchPreview } from './types'
import type { QuickSearchRow, QuickSearchType } from '@search/utils/search-rows'

/** First two dub languages, the rest as a count: `Japanese · English +2`. */
const formatLanguages = (languages: string[] = []) => {
  if (!languages.length) return undefined
  const rest = languages.length - 2
  const shown = languages.slice(0, 2).join(' · ')
  return rest > 0 ? `${shown} +${rest}` : shown
}

const getVoiceActorName = (
  preview: PreviewOf<'characters'> | undefined,
  lang: string
) => {
  const actor = preview?.voiceCast.find(({ language }) => language === lang)
  return actor && flipName(actor.name)
}

const characterFacts: Facts<'characters'> = (row, preview) => [
  ['Japanese', getVoiceActorName(preview, 'Japanese')],
  ['English', getVoiceActorName(preview, 'English')],
  ['Role', toSentenceCase(row.tag)],
  [
    'Dubs',
    preview?.voiceCast.length
      ? `${preview.voiceCast.length} languages`
      : undefined,
  ],
]

const artistFacts: Facts<'artists'> = (row, preview) => [
  ['Songs', findMeta(row, /^([\d,]+) SONGS$/)],
  ['Anime', findMeta(row, /^([\d,]+) ANIME$/)],
  ['Openings', preview?.opCount],
  ['Endings', preview?.edCount],
]

const staffFacts: Facts<'staff'> = (row, preview) => {
  const birthday = preview?.birthday ?? findMeta(row, /^B\. (.+)$/)
  const age = getAge(birthday)
  const date = formatFullDate(birthday)
  return [
    ['Voice roles', preview?.voiceRoles || findMeta(row, /^([\d,]+) ROLES$/)],
    ['Language', formatLanguages(preview?.languages)],
    ['Staff credits', preview?.credits || findMeta(row, /^([\d,]+) CREDITS$/)],
    ['Birthday', date && age !== undefined ? `${date} · ${age} y/o` : date],
  ]
}

const studioFacts: Facts<'studios'> = (row, preview) => [
  ['Established', preview?.established ?? findMeta(row, /^EST\. (.+)$/)],
  [
    'Titles',
    preview
      ? `${preview.studioWorks} as studio`
      : findMeta(row, /^([\d,]+) TITLES$/),
  ],
]

const magazineFacts: Facts<'magazines'> = (row, preview) => [
  ['Manga', findMeta(row, /^([\d,]+) MANGA$/)],
  ['Publishing now', preview?.publishing],
]

const factsByType: { [Type in QuickSearchType]: Facts<Type> } = {
  anime: animeFacts,
  manga: mangaFacts,
  music: musicFacts,
  characters: characterFacts,
  artists: artistFacts,
  staff: staffFacts,
  studios: studioFacts,
  magazines: magazineFacts,
}

/** The extras when they belong to `type`. */
export const getOwnPreview = <Type extends QuickSearchType>(
  type: Type,
  preview?: QuickSearchPreview
) => (preview?.type === type ? (preview as PreviewOf<Type>) : undefined)

/** Label/value cells of the facts grid (at most four). */
export const getPreviewFacts = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
): [string, string][] =>
  (factsByType[row.type] as Facts<typeof row.type>)(
    row,
    getOwnPreview(row.type, preview)
  )
    .filter(
      (fact): fact is [string, string | number] =>
        fact[1] !== undefined && fact[1] !== ''
    )
    .map(([label, value]): [string, string] => [label, String(value)])
    .slice(0, QUICK_SEARCH_PREVIEW_FACT_LIMIT)
