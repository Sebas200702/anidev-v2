/**
 * Actions pinned to the bottom of the quick-search preview panel.
 *
 * @module domains/search/components/quick-search/preview/actions
 * @remarks
 * The primary action always goes where Enter goes (the row link); a second
 * one appears only when the extras name a better next step.
 */
import { make } from '@search/components/quick-search/dom'
import {
  QUICK_SEARCH_PREVIEW_PRIMARY_ACTION,
  QUICK_SEARCH_PREVIEW_SECONDARY_ACTION,
} from './constants'
import { getOwnPreview } from '@search/utils/preview-facts'
import { makeLink, makePlayIcons } from './parts'
import { asPlayButton } from './songs'
import type { QuickSearchPreview } from '@search/utils/preview-facts'
import { buildFullSearchHref } from '@search/utils/search-rows'
import { buildCatalogHref } from '@utils/entity-route'
import { slugify } from '@utils/string'
import type { QuickSearchRow } from '@search/utils/search-rows'

const action = (href: string, label: string, className: string) => {
  const link = makeLink(href, className)
  link.textContent = label
  return link
}

const openAction = (row: QuickSearchRow, label = 'Open') => {
  const link = action(row.href, label, QUICK_SEARCH_PREVIEW_PRIMARY_ACTION)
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
  const song = getOwnPreview('artists', preview)?.topSongs[0]
  if (!song) return undefined
  const button = asPlayButton(
    make('button', `group/play ${QUICK_SEARCH_PREVIEW_PRIMARY_ACTION}`),
    song.title,
    song.audioUrl
  )
  button.append(...makePlayIcons('size-3'), 'Play top')
  return button
}

const mangaActions = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
): HTMLElement[] => {
  const anime = getOwnPreview('manga', preview)?.adaptation
  return [
    openAction(row),
    ...(anime
      ? [
          action(
            buildCatalogHref('anime', anime.malId, anime.title),
            'Watch anime',
            QUICK_SEARCH_PREVIEW_SECONDARY_ACTION
          ),
        ]
      : []),
  ]
}

const musicActions = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
): HTMLElement[] => {
  const loaded = getOwnPreview('music', preview)?.artist
  const artist = loaded?.name ?? row.subtitle
  const artistLink = loaded
    ? action(
        `/artist/${loaded.id}/${slugify(loaded.name) || 'artist'}`,
        'Artist page',
        QUICK_SEARCH_PREVIEW_SECONDARY_ACTION
      )
    : artist &&
      action(
        buildFullSearchHref(artist, 'music'),
        'All by artist',
        QUICK_SEARCH_PREVIEW_SECONDARY_ACTION
      )
  return [
    openAction(row, row.href.startsWith('/anime/') ? 'Open anime' : 'Open'),
    ...(artistLink ? [artistLink] : []),
  ]
}

/** Primary (and optional secondary) action of the previewed row. */
export const makeActions = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
): HTMLElement[] => {
  switch (row.type) {
    case 'manga':
      return mangaActions(row, preview)
    case 'music':
      return musicActions(row, preview)
    case 'artists': {
      const play = playTop(preview)
      return play
        ? [
            play,
            action(row.href, 'Open', QUICK_SEARCH_PREVIEW_SECONDARY_ACTION),
          ]
        : [openAction(row)]
    }
    case 'studios': {
      const works = getOwnPreview('studios', preview)?.studioWorks
      return [openAction(row, works ? `All ${works} titles` : 'Open')]
    }
    case 'magazines': {
      const works = getOwnPreview('magazines', preview)?.works
      return [openAction(row, works ? `Browse ${works} manga` : 'Open')]
    }
    default:
      return [openAction(row)]
  }
}
