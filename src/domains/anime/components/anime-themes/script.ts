/**
 * Theme play buttons of the openings & endings list, driven by the player.
 *
 * @module domains/anime/components/anime-themes/script
 * @remarks
 * A `data-theme-play` click dispatches `playNow` (Shift+click `enqueue`) to
 * the persistent media shell, so playback survives route changes. This script
 * owns no `Audio`: it only mirrors the player state on the buttons. The
 * button of the track that plays carries `aria-pressed="true"` (pause icon);
 * a track whose audio cannot be played disables its buttons. A
 * `data-theme-card` ancestor gets `--theme-progress` (a percentage) while it
 * plays and its `data-theme-time` element counts the position. Buttons
 * sharing a source (grid and list views) all mirror that state. One
 * delegated listener covers lists swapped in later by the lazy detail tabs.
 */
import { playMusic } from '@player/commands'
import { selectTrackStatus } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { parseMusicId } from '@player/utils/music-item'
import { PLAY_SELECTOR } from './player-constants'
import { formatPlaybackTime, getProgressPercent } from './progress'

const getButtons = () =>
  document.querySelectorAll<HTMLButtonElement>(PLAY_SELECTOR)

const showProgress = (
  button: HTMLButtonElement,
  percent: string,
  time?: string
) => {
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
      button.disabled = true
      button.setAttribute('aria-label', 'Preview unavailable')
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

const toggle = (button: HTMLButtonElement, isEnqueue: boolean) => {
  const audioUrl = button.dataset.themePlay
  if (!audioUrl) return
  playMusic(
    {
      audioUrl,
      title:
        button.dataset.themeTitle || button.getAttribute('aria-label') || '',
      artist: button.dataset.themeArtist,
      artworkUrl: button.dataset.themeCover,
    },
    { isEnqueue }
  )
}

const onClick = (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return
  const button = event.target.closest<HTMLButtonElement>(PLAY_SELECTOR)
  if (button) toggle(button, event.shiftKey)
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
  document.addEventListener('click', onClick)
  const unsubscribe = playerStore.subscribe(render)
  render()
  const dispose = () => {
    unsubscribe()
    document.removeEventListener('click', onClick)
  }
  disposeCurrent = dispose
  return dispose
}
