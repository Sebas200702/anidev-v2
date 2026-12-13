/**
 * @module domains/music/components/music-page/playlist-menu
 * @remarks "Añadir a playlist": a menu under the hero button with the viewer's
 * playlists and a field to start a new one with this song. Anonymous viewers
 * get a sign-in note. The menu closes on Escape, on an outside click and after
 * a choice; the result is announced in the hero's live region.
 */
import {
  addToPlaylist,
  createPlaylist,
  listPlaylists,
  type OwnedPlaylist,
} from './api'
import {
  getAddedMessage,
  MUSIC_PAGE_MESSAGES,
  PLAYLIST_NAME_MAX,
} from './constants'

const ITEM_CLASS =
  'font-label text-on-surface hover:bg-surface-overlay focus-visible:outline-focus flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 px-3 text-left text-xs tracking-[0.12em] uppercase focus-visible:outline-2 focus-visible:-outline-offset-2'

const make = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string
): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag)
  element.className = className
  if (text !== undefined) element.textContent = text
  return element
}

const fetcher = (url: string, init?: RequestInit) => fetch(url, init)

/** Wires the playlist trigger of the hero. */
export const bindPlaylistMenu = (
  root: HTMLElement,
  say: (message: string) => void
): (() => void) => {
  const trigger = root.querySelector<HTMLButtonElement>(
    '[data-music-playlist-trigger]'
  )
  const musicId = Number(root.dataset.musicId)
  const isSignedIn = root.dataset.signedIn === 'true'
  if (!trigger) return () => {}
  let menu: HTMLElement | undefined

  const close = () => {
    menu?.remove()
    menu = undefined
    trigger.setAttribute('aria-expanded', 'false')
  }

  const finish = (name: string, outcome: 'added' | 'duplicate' | 'error') => {
    close()
    say(
      outcome === 'error'
        ? MUSIC_PAGE_MESSAGES.playlistFailed
        : getAddedMessage(outcome, name)
    )
  }

  const addTo = async ({ id, name }: { id: number; name: string }) =>
    finish(name, await addToPlaylist(fetcher, id, musicId))

  const renderNewForm = (container: HTMLElement) => {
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
    form.addEventListener('submit', async (event) => {
      event.preventDefault()
      const name = input.value.trim()
      if (!name) return
      const created = await createPlaylist(fetcher, name)
      if (!created) return finish(name, 'error')
      await addTo(created)
    })
    container.append(form)
  }

  const renderItems = (container: HTMLElement, playlists: OwnedPlaylist[]) => {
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
      item.addEventListener('click', () => void addTo(playlist))
      container.append(item)
    }
  }

  const open = async () => {
    if (!isSignedIn) return say(MUSIC_PAGE_MESSAGES.signInPlaylist)
    if (menu) return close()
    const playlists = await listPlaylists(fetcher)
    if (!playlists) return say(MUSIC_PAGE_MESSAGES.playlistsFailed)
    menu = make(
      'div',
      'absolute top-full left-0 z-30 mt-2 flex w-72 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-editorial border-2 border-border-strong bg-surface-raised shadow-hard'
    )
    menu.setAttribute('role', 'menu')
    menu.setAttribute('aria-label', 'Añadir a playlist')
    renderItems(menu, playlists)
    renderNewForm(menu)
    trigger.setAttribute('aria-expanded', 'true')
    trigger.insertAdjacentElement('afterend', menu)
    menu.querySelector<HTMLElement>('button, input')?.focus()
  }

  const onDocument = (event: Event) => {
    if (
      menu &&
      event.target instanceof Node &&
      !menu.contains(event.target) &&
      !trigger.contains(event.target)
    )
      close()
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !menu) return
    close()
    trigger.focus()
  }

  trigger.addEventListener('click', () => void open())
  document.addEventListener('click', onDocument)
  document.addEventListener('keydown', onKey)
  return () => {
    close()
    document.removeEventListener('click', onDocument)
    document.removeEventListener('keydown', onKey)
  }
}
