/**
 * Actions pinned to the bottom of the quick-search preview panel.
 *
 * @module domains/search/components/quick-search/preview/actions
 * @remarks
 * The primary action always goes where Enter goes (the row link); a second
 * one appears only when the extras name a better next step.
 */
import { qsText } from '@search/components/quick-search/text'
import { format } from '@shared/i18n/messages'
import { make } from '@search/components/quick-search/dom'
import {
  QUICK_SEARCH_PREVIEW_PRIMARY_ACTION,
  QUICK_SEARCH_PREVIEW_SECONDARY_ACTION,
} from './constants'
import {
  getOwnPreview,
  type QuickSearchPreview,
} from '@search/utils/preview-facts'
import { makeLink, makePlayIcons } from './parts'
import { asPlayButton } from './songs'
import {
  buildFullSearchHref,
  type QuickSearchRow,
} from '@search/utils/search-rows'
import { buildCatalogHref } from '@utils/entity-route'
import { slugify } from '@utils/string'

const action = (href: string, label: string, className: string) => {
  const link = makeLink(href, className)
  link.textContent = label
  return link
}

const openAction = (row: QuickSearchRow, label = qsText().open) => {
  const link = action(row.href, label, QUICK_SEARCH_PREVIEW_PRIMARY_ACTION)
  link.append(
    make(
      'kbd',
      'font-label rounded-editorial border border-b-2 border-neutral-50/60 px-1.5 py-0.5 text-11 leading-none',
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
  button.append(...makePlayIcons('size-3'), qsText().playTop)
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
            qsText().watchAnime,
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
        qsText().artistPage,
        QUICK_SEARCH_PREVIEW_SECONDARY_ACTION
      )
    : artist &&
      action(
        buildFullSearchHref(artist, 'music'),
        qsText().allByArtist,
        QUICK_SEARCH_PREVIEW_SECONDARY_ACTION
      )
  return [
    openAction(
      row,
      row.href.startsWith('/anime/') ? qsText().openAnime : qsText().open
    ),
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
            action(
              row.href,
              qsText().open,
              QUICK_SEARCH_PREVIEW_SECONDARY_ACTION
            ),
          ]
        : [openAction(row)]
    }
    case 'studios': {
      const works = getOwnPreview('studios', preview)?.studioWorks
      return [
        openAction(
          row,
          works ? format(qsText().allTitles, { count: works }) : undefined
        ),
      ]
    }
    case 'magazines': {
      const works = getOwnPreview('magazines', preview)?.works
      return [
        openAction(
          row,
          works ? format(qsText().browseManga, { count: works }) : undefined
        ),
      ]
    }
    default:
      return [openAction(row)]
  }
}
