/**
 * @module domains/music/components/music-page/playlist-menu
 * @remarks "Añadir a playlist": a menu under the hero button with the viewer's
 * playlists and a field to start a new one with this song. Anonymous viewers
 * get a sign-in note. The menu closes on Escape, on an outside click and after
 * a choice; the result is announced in the hero's live region.
 */
import { addToPlaylist, createPlaylist, listPlaylists } from './api'
import { getAddedMessage, MUSIC_PAGE_MESSAGES } from './constants'
import { makeMenu, renderItems, renderNewForm } from './menu-dom'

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

  const open = async () => {
    if (!isSignedIn) return say(MUSIC_PAGE_MESSAGES.signInPlaylist)
    if (menu) return close()
    const playlists = await listPlaylists(fetcher)
    if (!playlists) return say(MUSIC_PAGE_MESSAGES.playlistsFailed)
    menu = makeMenu()
    renderItems(menu, playlists, (playlist) => void addTo(playlist))
    renderNewForm(menu, async (name) => {
      const created = await createPlaylist(fetcher, name)
      if (!created) return finish(name, 'error')
      await addTo(created)
    })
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
