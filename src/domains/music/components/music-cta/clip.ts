/**
 * The play button and bar of the quiz, over the 30 s preview slot.
 *
 * @module domains/music/components/music-cta/clip
 * @remarks Returns a disposer. The clip stops when the page is swapped.
 */
import { previewSlot, previewStore } from '@player/services/preview'
import { clientText } from '@shared/i18n/translate/client'

const clock = (seconds: number) =>
  `0:${String(Math.min(30, Math.floor(seconds))).padStart(2, '0')}`

export const initClip = (
  root: HTMLElement,
  current: () => HTMLElement
): (() => void) => {
  const button = root.querySelector<HTMLButtonElement>('[data-quiz-play]')
  const bar = root.querySelector<HTMLElement>('[data-quiz-progress]')
  const time = root.querySelector('[data-quiz-time]')
  const isMine = () => {
    const { musicId, status } = previewStore.getState()
    const isActive = status === 'playing' || status === 'loading'
    return isActive && musicId === Number(current().dataset.musicId)
  }

  const draw = () => {
    const { position, duration, status, musicId } = previewStore.getState()
    const isShown = isMine()
    button?.toggleAttribute('data-playing', isShown)
    button?.setAttribute(
      'aria-label',
      isShown ? clientText('Stop clip') : clientText('Play clip')
    )
    const done = isShown && duration > 0 ? position / duration : 0
    if (bar) bar.style.width = `${Math.min(1, Math.max(0, done)) * 100}%`
    if (time) time.textContent = `${clock(isShown ? position : 0)} / 0:30`
    const error = root.querySelector<HTMLElement>('[data-quiz-error]')
    const isHere = musicId === Number(current().dataset.musicId)
    if (error) error.hidden = !(status === 'error' && isHere)
  }

  const toggle = () => {
    if (isMine()) return previewSlot.stop()
    const { musicId, audio, duration } = current().dataset
    void previewSlot.start(Number(musicId), {
      audioUrl: audio,
      duration: duration ? Number(duration) : undefined,
    })
  }

  const stop = () => {
    if (isMine()) previewSlot.stop()
  }
  const leave = () => {
    previewSlot.stop()
    dispose()
  }
  const unsubscribe = previewStore.subscribe(draw)
  const dispose = () => {
    unsubscribe()
    document.removeEventListener('astro:before-swap', leave)
    button?.removeEventListener('click', toggle)
  }
  if (button) button.hidden = false
  for (const hint of root.querySelectorAll<HTMLElement>('[data-quiz-hint]'))
    hint.hidden = false
  button?.addEventListener('click', toggle)
  document.addEventListener('astro:before-swap', leave)
  draw()
  return stop
}
