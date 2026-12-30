/**
 * Corner overlays of the quick-search preview hero: score, notes and the
 * music play button.
 *
 * @module domains/search/components/quick-search/preview/hero-overlays
 */
import { localizeNote, localizeRowMeta } from '@search/utils/localize-row'
import { qsWords, qsText } from '@search/components/quick-search/text'
import { format } from '@shared/i18n/messages'
import { make } from '@search/components/quick-search/dom'
import {
  formatCompact,
  getMetaParts,
  getOwnPreview,
  type QuickSearchPreview,
} from '@search/utils/preview-facts'
import { makePlayIcons } from './parts'
import { asPlayButton } from './songs'
import { ICON_PATHS } from '@search/components/quick-search/render/constants'
import { makeIcon } from '@search/components/quick-search/render/parts'
import type { QuickSearchRow } from '@search/utils/search-rows'

/** Small caption of a hero corner. */
export const makeHeroNote = (text: string) =>
  make('span', 'plate-label text-10 text-neutral-200', text)

/** Accent caption of a hero corner (rank, age of a studio). */
export const makeHeroAccentNote = (text: string) =>
  make('span', 'plate-label text-editorial-ink text-10', text)

/** Big score with its star. */
export const makeScore = (score: string) => {
  const big = make(
    'span',
    'font-label text-on-surface flex items-center gap-1.5 text-30 leading-none [@media(max-height:820px)]:text-24'
  )
  big.append(
    makeIcon(
      ICON_PATHS.star,
      'text-editorial-ink size-5.5 [@media(max-height:820px)]:size-4.5',
      'filled'
    )
  )
  big.append(score)
  return big
}

/** Bottom-right notes: rank, votes, popularity, counts. */
export const getHeroNotes = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
) => {
  const anime = getOwnPreview('anime', preview)
  const manga = getOwnPreview('manga', preview)
  const votes = formatCompact(anime?.scoredBy)
  const members = formatCompact(manga?.members)
  const others = /\+(\d+)$/.exec(row.meta)?.[1]
  const roles = getMetaParts(row).find((part) => / (ROLES|CREDITS)$/.test(part))
  return [
    row.note && makeHeroAccentNote(localizeNote(qsWords(), row.note)),
    manga?.popularityRank &&
      makeHeroNote(format(qsText().popularity, { rank: manga.popularityRank })),
    votes &&
      makeHeroNote(format(qsText().votes, { count: qsWords().number(votes) })),
    members &&
      makeHeroNote(
        format(qsText().members, { count: qsWords().number(members) })
      ),
    row.type === 'characters' &&
      makeHeroNote(
        format(qsText().animeCount, { count: Number(others ?? 0) + 1 })
      ),
    row.type === 'staff' &&
      roles &&
      makeHeroNote(localizeRowMeta(qsWords(), roles).toLowerCase()),
  ].filter((node): node is HTMLElement => node instanceof HTMLElement)
}

/** Big play button of a music hero. */
export const makeMusicPlay = (row: QuickSearchRow) => {
  if (!row.audioUrl) return []
  const button = asPlayButton(
    make(
      'button',
      'group/play bg-editorial-accent hover:bg-brand-800 focus-visible:outline-focus focus-visible:outline-2 focus-visible:outline-offset-2 border-border-strong grid size-12 cursor-pointer place-items-center rounded-full border-2 [@media(max-height:820px)]:size-10 text-on-brand shadow-hard-sm transition-colors'
    ),
    row.title,
    row.audioUrl
  )
  button.append(...makePlayIcons('size-5'))
  const box = make(
    'span',
    'absolute right-2.75 bottom-2.75 flex flex-row-reverse items-center gap-2.5'
  )
  box.append(button, makeHeroNote(qsText().preview))
  return [box]
}
