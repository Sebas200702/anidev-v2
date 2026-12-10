/**
 * Audio preview of the openings & endings playlist.
 *
 * @module domains/anime/components/anime-themes/script
 * @remarks
 * One shared `Audio` element plays the `data-theme-play` button's source;
 * the playing button carries `aria-pressed="true"` (pause icon). A source
 * that fails to load disables its button. One delegated listener covers
 * lists swapped in later by the lazy detail tabs. A `data-theme-card`
 * ancestor of the button gets `--theme-progress` (a percentage) while it
 * plays, and its `data-theme-time` element counts the position. Buttons
 * sharing a source (grid and list views) all mirror that state.
 */
import { PLAY_SELECTOR } from './player-constants'
import { formatPlaybackTime, getProgressPercent } from './progress'

let audio: HTMLAudioElement | undefined
let activeButton: HTMLButtonElement | undefined

/**
 * Every button playing the same source as `button`: the grid and list views
 * of a search each render one, and both must show the same state.
 */
const getTwins = (button: HTMLButtonElement | undefined) => {
  const source = button?.dataset.themePlay
  if (!source) return []
  return [
    ...document.querySelectorAll<HTMLButtonElement>(
      `[data-theme-play="${CSS.escape(source)}"]`
    ),
  ]
}

const setPressed = (button: HTMLButtonElement | undefined, isOn: boolean) => {
  for (const twin of getTwins(button))
    twin.setAttribute('aria-pressed', String(isOn))
}

const showProgress = (
  button: HTMLButtonElement | undefined,
  percent: string,
  time?: string
) => {
  for (const twin of getTwins(button)) {
    const card = twin.closest<HTMLElement>('[data-theme-card]')
    if (!card) continue
    card.style.setProperty('--theme-progress', percent)
    const clock = card.querySelector<HTMLElement>('[data-theme-time]')
    if (clock) clock.textContent = time ?? clock.dataset.themeTime ?? ''
  }
}

const reportProgress = () => {
  if (!audio) return
  const { currentTime, duration } = audio
  showProgress(
    activeButton,
    getProgressPercent(currentTime, duration),
    formatPlaybackTime(currentTime)
  )
}

const stop = () => {
  audio?.pause()
  setPressed(activeButton, false)
  showProgress(activeButton, '0%')
  activeButton = undefined
}

const getAudio = () => {
  if (audio) return audio
  audio = new Audio()
  audio.preload = 'none'
  audio.addEventListener('ended', stop)
  audio.addEventListener('timeupdate', reportProgress)
  audio.addEventListener('error', () => {
    if (!activeButton) return
    for (const twin of getTwins(activeButton)) {
      twin.disabled = true
      twin.setAttribute('aria-label', 'Preview unavailable')
    }
    stop()
  })
  return audio
}

const toggle = (button: HTMLButtonElement) => {
  const source = button.dataset.themePlay
  if (!source) return
  // A twin in the other view toggles the same preview.
  if (source === activeButton?.dataset.themePlay) return stop()
  stop()
  const player = getAudio()
  player.src = source
  activeButton = button
  setPressed(button, true)
  player.play().catch(() => {
    // Autoplay refusals and aborted loads only reset the button; real load
    // failures also arrive through the `error` listener.
    if (activeButton === button) stop()
  })
}

const onClick = (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return
  const button = event.target.closest<HTMLButtonElement>(PLAY_SELECTOR)
  if (button) toggle(button)
}

let disposeCurrent: (() => void) | undefined

/**
 * Installs one delegated listener for every theme play button.
 *
 * @remarks Idempotent: a second call replaces the first listener, so the
 * component script and the detail tab bar can both call it. Disposing stops
 * any preview, so playback never outlives a page swap.
 *
 * @returns A disposer that removes the listener and stops playback
 */
export const initThemePlayer = (): (() => void) => {
  disposeCurrent?.()
  document.addEventListener('click', onClick)
  const dispose = () => {
    stop()
    document.removeEventListener('click', onClick)
  }
  disposeCurrent = dispose
  return dispose
}
