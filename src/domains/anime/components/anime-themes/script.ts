/**
 * Audio preview of the openings & endings playlist.
 *
 * @module domains/anime/components/anime-themes/script
 * @remarks
 * One shared `Audio` element plays the `data-theme-play` button's source;
 * the playing button carries `aria-pressed="true"` (pause icon). A source
 * that fails to load disables its button. One delegated listener covers
 * lists swapped in later by the lazy detail tabs.
 */

const PLAY_SELECTOR = '[data-theme-play]'

let audio: HTMLAudioElement | undefined
let activeButton: HTMLButtonElement | undefined

const setPressed = (button: HTMLButtonElement | undefined, isOn: boolean) =>
  button?.setAttribute('aria-pressed', String(isOn))

const stop = () => {
  audio?.pause()
  setPressed(activeButton, false)
  activeButton = undefined
}

const getAudio = () => {
  if (audio) return audio
  audio = new Audio()
  audio.preload = 'none'
  audio.addEventListener('ended', stop)
  audio.addEventListener('error', () => {
    if (!activeButton) return
    activeButton.disabled = true
    activeButton.setAttribute('aria-label', 'Preview unavailable')
    stop()
  })
  return audio
}

const toggle = (button: HTMLButtonElement) => {
  const source = button.dataset.themePlay
  if (!source) return
  if (button === activeButton) return stop()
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
