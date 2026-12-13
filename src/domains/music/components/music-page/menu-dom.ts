/**
 * @module domains/music/components/music-page/menu-dom
 * @remarks DOM builders of the "Añadir a playlist" menu: the list of the
 * viewer's playlists and the field that starts a new one. They only build
 * elements and call back; the requests live in the menu controller.
 */
import type { OwnedPlaylist } from './api'
import { MUSIC_PAGE_MESSAGES, PLAYLIST_NAME_MAX } from './constants'

const ITEM_CLASS =
  'font-label text-on-surface hover:bg-surface-overlay focus-visible:outline-focus flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 px-3 text-left text-xs tracking-[0.12em] uppercase focus-visible:outline-2 focus-visible:-outline-offset-2'

export const make = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string
): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag)
  element.className = className
  if (text !== undefined) element.textContent = text
  return element
}

/** The floating container of the menu. */
export const makeMenu = (): HTMLElement => {
  const menu = make(
    'div',
    'absolute top-full left-0 z-30 mt-2 flex w-72 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-editorial border-2 border-border-strong bg-surface-raised shadow-hard'
  )
  menu.setAttribute('role', 'menu')
  menu.setAttribute('aria-label', 'Añadir a playlist')
  return menu
}

/** One button per playlist (or the empty note); `onPick` gets the chosen one. */
export const renderItems = (
  container: HTMLElement,
  playlists: OwnedPlaylist[],
  onPick: (playlist: OwnedPlaylist) => void
): void => {
  if (playlists.length === 0)
    container.append(
      make(
        'p',
        'px-3 py-2 text-sm text-on-surface-muted',
        MUSIC_PAGE_MESSAGES.noPlaylists
      )
    )
  for (const playlist of playlists) {
    const item = make('button', ITEM_CLASS)
    item.type = 'button'
    item.setAttribute('role', 'menuitem')
    item.append(
      make('span', 'truncate', playlist.name),
      make(
        'span',
        'text-on-surface-subtle tabular-nums',
        String(playlist.trackCount)
      )
    )
    item.addEventListener('click', () => onPick(playlist))
    container.append(item)
  }
}

/** The "Nueva playlist" field; `onCreate` gets the trimmed, non-empty name. */
export const renderNewForm = (
  container: HTMLElement,
  onCreate: (name: string) => void
): void => {
  const form = make('form', 'flex gap-2 border-t border-border p-2')
  const input = make(
    'input',
    'min-w-0 flex-1 rounded-editorial border-2 border-border-strong bg-surface px-2 text-sm text-on-surface'
  )
  input.maxLength = PLAYLIST_NAME_MAX
  input.placeholder = 'Nueva playlist'
  input.setAttribute('aria-label', 'Nombre de la nueva playlist')
  const submit = make(
    'button',
    'button-secondary h-9 px-3 text-[11px]',
    'Crear'
  )
  submit.type = 'submit'
  form.append(input, submit)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const name = input.value.trim()
    if (name) onCreate(name)
  })
  container.append(form)
}
