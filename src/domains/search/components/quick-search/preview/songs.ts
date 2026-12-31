/**
 * Song lists and store links of the music and artist previews.
 *
 * @module domains/search/components/quick-search/preview/songs
 * @remarks
 * Song rows are `data-qs-play` buttons: the modal's delegated click handler
 * plays them through `audio.ts`, one preview at a time.
 */
import { qsText } from '@search/components/quick-search/text'
import { format } from '@shared/i18n/messages'
import { make } from '@search/components/quick-search/dom'
import { makeImage, makeLink, makePlayIcons } from './parts'
import type { PreviewSong } from '@search/utils/preview-facts'
import { STORE_ICONS } from '@search/components/quick-search/render/constants'
import { makeIcon } from '@search/components/quick-search/render/parts'
import type { QuickSearchStream } from '@search/utils/search-rows'

/** Makes `button` a play toggle of `audioUrl`; the labels reach the player. */
export const asPlayButton = (
  button: HTMLElement,
  title: string,
  audioUrl: string,
  details: { artist?: string; coverUrl?: string } = {}
) => {
  button.setAttribute('type', 'button')
  button.setAttribute('tabindex', '-1')
  button.setAttribute('aria-label', format(qsText().play, { title }))
  button.setAttribute('aria-pressed', 'false')
  button.dataset.qsPlay = audioUrl
  button.dataset.qsTitle = title
  if (details.artist) button.dataset.qsArtist = details.artist
  if (details.coverUrl) button.dataset.qsCover = details.coverUrl
  return button
}

const makeSongRow = (song: PreviewSong) => {
  const row = asPlayButton(
    make(
      'button',
      'group/play hover:bg-surface-overlay rounded-editorial text-on-surface flex h-10 w-full min-w-0 cursor-pointer items-center gap-2.5 text-left transition-colors'
    ),
    song.title,
    song.audioUrl,
    { coverUrl: song.coverUrl }
  )
  const text = make('span', 'flex min-w-0 flex-1 flex-col gap-0.5')
  text.append(
    make('span', 'truncate text-sm font-bold', song.title),
    make(
      'span',
      'font-label text-on-surface-muted truncate text-11 tracking-[0.08em] uppercase',
      [song.typeCode, song.animeTitle].filter(Boolean).join(' · ')
    )
  )
  const icon = make('span', 'text-editorial-ink shrink-0 pr-1')
  icon.append(...makePlayIcons('size-4'))
  row.append(
    makeImage(
      song.coverUrl,
      'border-border-strong bg-surface-overlay size-9 shrink-0 rounded-lg border object-cover',
      72
    ),
    text,
    icon
  )
  return row
}

/** Playable song rows (top songs, more by the artist). */
export const makeSongList = (songs: PreviewSong[]) => {
  const list = make('div', 'flex shrink-0 flex-col gap-1')
  list.append(...songs.map(makeSongRow))
  return list
}

/** Store buttons of a song, three to a row. */
export const makeStoreGrid = (streams: QuickSearchStream[]) => {
  const grid = make('div', 'grid shrink-0 grid-cols-3 gap-1.5')
  for (const { provider, url } of streams) {
    const store = STORE_ICONS[provider]
    if (!store) continue
    const link = makeLink(
      url,
      'font-label border-border-strong rounded-editorial hover:border-on-surface hover:text-on-surface flex h-9 min-w-0 items-center justify-center gap-1.5 border text-10 tracking-[0.1em] text-neutral-200 uppercase transition-colors'
    )
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', 'noopener noreferrer')
    link.setAttribute('title', store.name)
    link.append(
      makeIcon(store.path, 'size-4 shrink-0'),
      make('span', 'truncate', store.name.split(' ')[0])
    )
    grid.append(link)
  }
  return grid
}
