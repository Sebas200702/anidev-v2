/**
 * Theme preview playback for music rows of the quick-search modal.
 *
 * @module shared/components/quick-search/render/audio
 * @remarks
 * One `Audio` element for the whole modal: starting a row stops the other.
 * The play button mirrors the anime page's theme row (`aria-pressed`).
 */

let player: HTMLAudioElement | null = null
let current: HTMLButtonElement | null = null

const release = () => {
  current?.setAttribute('aria-pressed', 'false')
  current = null
}

/** Stops any preview (closing the modal). */
export const stopAudio = () => {
  player?.pause()
  release()
}

/** Plays the button's `data-qs-play` source, or pauses it if it is playing. */
export const toggleAudio = (button: HTMLButtonElement) => {
  const source = button.dataset.qsPlay
  if (!source) return
  if (current === button) {
    stopAudio()
    return
  }
  stopAudio()
  player ??= new Audio()
  player.onended = release
  player.src = source
  current = button
  button.setAttribute('aria-pressed', 'true')
  player.play().catch(() => {
    button.disabled = true
    release()
  })
}
