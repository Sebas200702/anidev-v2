/**
 * Click-to-play surfaces of the music cards, driven by the player.
 *
 * @module domains/anime/components/theme-player/script
 * @remarks
 * A `data-theme-play` card is a real link to the song's page (`/music/<id>/<slug>`).
 * A plain click plays the song and opens that page through the Astro router
 * (`openMusicPlayer`); Shift+click enqueues without leaving the page;
 * Cmd/Ctrl/Alt or middle click is left to the browser (new tab). Playback
 * lives in the persistent media shell, so it survives route changes. This script
 * owns no `Audio`: it only mirrors the player state on the buttons. The
 * button of the track that plays carries `aria-pressed="true"` (pause icon);
 * a track whose audio cannot be played disables its buttons. A
 * `data-theme-card` ancestor gets `--theme-progress` (a percentage) while it
 * plays and its `data-theme-time` element counts the position. Buttons
 * sharing a source (grid and list views) all mirror that state. One
 * delegated listener covers lists swapped in later by the lazy detail tabs.
 */
import { clientText } from '@shared/i18n/translate/client'
import { playMusic, queueMusicFollowing } from '@player/commands'
import { getFollowingThemes } from './list-following'
import { selectTrackStatus } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { parseMusicId } from '@player/utils/music-item'
import { openMusicPlayer } from '@player/utils/open-music-player'
import { PLAY_SELECTOR } from './player-constants'
import { formatPlaybackTime, getProgressPercent } from './progress'

const getButtons = () => document.querySelectorAll<HTMLElement>(PLAY_SELECTOR)

const showProgress = (button: HTMLElement, percent: string, time?: string) => {
  const card = button.closest<HTMLElement>('[data-theme-card]')
  if (!card) return
  card.style.setProperty('--theme-progress', percent)
  const clock = card.querySelector<HTMLElement>('[data-theme-time]')
  if (clock) clock.textContent = time ?? clock.dataset.themeTime ?? ''
}

/** Mirrors the player state on every theme button of the page. */
const render = () => {
  const state = playerStore.getState()
  const { positionAt, durationSeconds } = state.playback
  for (const button of getButtons()) {
    const track = selectTrackStatus(
      state,
      parseMusicId(button.dataset.themePlay ?? '')
    )
    button.setAttribute('aria-pressed', String(track === 'playing'))
    if (track === 'error') {
      if (button instanceof HTMLButtonElement) button.disabled = true
      button.setAttribute('aria-disabled', 'true')
      button.setAttribute('aria-label', clientText('Playback unavailable'))
    }
    if (track === 'playing' || track === 'paused')
      showProgress(
        button,
        getProgressPercent(positionAt.position, durationSeconds ?? Number.NaN),
        formatPlaybackTime(positionAt.position)
      )
    else showProgress(button, '0%')
  }
}

const readInput = (button: HTMLElement) => ({
  audioUrl: button.dataset.themePlay ?? '',
  title: button.dataset.themeTitle || button.getAttribute('aria-label') || '',
  artist: button.dataset.themeArtist,
  artworkUrl: button.dataset.themeCover,
  animeId: Number(button.dataset.themeAnime) || undefined,
  animeTitle: button.dataset.themeAnimeTitle,
  themeLabel: button.dataset.themeLabel,
})

const isBrowserClick = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey

const onClick = (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return
  const button = event.target.closest<HTMLElement>(PLAY_SELECTOR)
  if (!button?.dataset.themePlay) return
  if (isBrowserClick(event)) return
  event.preventDefault()
  if (button.getAttribute('aria-disabled') === 'true') return
  if (event.shiftKey) playMusic(readInput(button), { isEnqueue: true })
  else if (openMusicPlayer(readInput(button)))
    queueMusicFollowing(getFollowingThemes(button))
}

let disposeCurrent: (() => void) | undefined

/**
 * Installs one delegated listener for every theme play button.
 *
 * @remarks Idempotent: a second call replaces the first listener, so the
 * component script and the detail tab bar can both call it. Disposing does
 * not stop playback: the player outlives the page.
 *
 * @returns A disposer that removes the listener and the store subscription
 */
export const initThemePlayer = (): (() => void) => {
  disposeCurrent?.()
  // Capture: the client router also listens on the document and would follow
  // the link first, taking the page from under a question about the queue.
  document.addEventListener('click', onClick, true)
  const unsubscribe = playerStore.subscribe(render)
  render()
  const dispose = () => {
    unsubscribe()
    document.removeEventListener('click', onClick, true)
  }
  disposeCurrent = dispose
  return dispose
}
