/**
 * Actions pinned to the bottom of the quick-search preview panel.
 *
 * @module shared/components/quick-search/preview-actions
 * @remarks
 * The primary action always goes where Enter goes (the row link); a second
 * one appears only when the extras name a better next step.
 */
import { make } from './dom'
import { previewOf } from './preview-facts'
import { makeLink, makePlayIcons } from './preview-parts'
import { asPlayButton } from './preview-songs'
import type { QuickSearchPreview } from './preview-types'
import { buildFullSearchHref } from './row-guards'
import type { QuickSearchRow } from './types'

const PRIMARY = 'button-primary min-w-0 flex-1 whitespace-nowrap'
const SECONDARY = 'button-secondary min-w-0 flex-1 whitespace-nowrap'

const action = (href: string, label: string, className: string) => {
  const link = makeLink(href, className)
  link.textContent = label
  return link
}

const openAction = (row: QuickSearchRow, label = 'Open') => {
  const link = action(row.href, label, PRIMARY)
  link.append(
    make(
      'kbd',
      'font-label rounded-editorial border border-b-2 border-neutral-50/60 px-1.5 py-0.5 text-[11px] leading-none',
      '↵'
    )
  )
  return link
}

const playTop = (preview?: QuickSearchPreview) => {
  const song = previewOf('artists', preview)?.topSongs[0]
  if (!song) return undefined
  const button = asPlayButton(
    make('button', `group/play ${PRIMARY}`),
    song.title,
    song.audioUrl
  )
  button.append(...makePlayIcons('size-3'), 'Play top')
  return button
}

/** Primary (and optional secondary) action of the previewed row. */
export const makeActions = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
): HTMLElement[] => {
  switch (row.type) {
    case 'manga': {
      const anime = previewOf('manga', preview)?.adaptation
      return [
        openAction(row),
        ...(anime
          ? [action(`/anime/${anime.malId}`, 'Watch anime', SECONDARY)]
          : []),
      ]
    }
    case 'music': {
      const artist = previewOf('music', preview)?.artist?.name ?? row.subtitle
      return [
        openAction(row, row.href.startsWith('/anime/') ? 'Open anime' : 'Open'),
        ...(artist
          ? [
              action(
                buildFullSearchHref(artist, 'music'),
                'All by artist',
                SECONDARY
              ),
            ]
          : []),
      ]
    }
    case 'artists': {
      const play = playTop(preview)
      return play
        ? [play, action(row.href, 'Open', SECONDARY)]
        : [openAction(row)]
    }
    case 'studios': {
      const works = previewOf('studios', preview)?.studioWorks
      return [openAction(row, works ? `All ${works} titles` : 'Open')]
    }
    case 'magazines': {
      const works = previewOf('magazines', preview)?.works
      return [openAction(row, works ? `Browse ${works} manga` : 'Open')]
    }
    default:
      return [openAction(row)]
  }
}
