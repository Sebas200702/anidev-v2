/**
 * @module domains/music/components/music-page/like
 * @remarks The like button of the hero. The state flips at once and the
 * request settles it: a failure restores the previous state and says so. An
 * anonymous viewer gets a sign-in note instead of a request.
 */
import { sendLike } from './api'
import { MUSIC_PAGE_MESSAGES } from './constants'
import { applyLike } from './helpers'

/** Mirrors a like state on the button. */
const render = (
  button: HTMLButtonElement,
  state: { isLiked: boolean; count: number }
): void => {
  button.setAttribute('aria-pressed', String(state.isLiked))
  button.dataset.count = String(state.count)
  const count = button.querySelector('[data-music-like-count]')
  if (count) count.textContent = String(state.count)
}

/**
 * Wires the like button of the page.
 *
 * @param say - Writes a message in the hero's live region
 * @returns A disposer
 */
export const bindLike = (
  root: HTMLElement,
  say: (message: string) => void
): (() => void) => {
  const button = root.querySelector<HTMLButtonElement>('[data-music-like]')
  const musicId = Number(root.dataset.musicId)
  if (!button) return () => {}

  const read = () => ({
    isLiked: button.getAttribute('aria-pressed') === 'true',
    count: Number(button.dataset.count) || 0,
  })

  const onClick = async () => {
    if (button.dataset.signedIn !== 'true')
      return say(MUSIC_PAGE_MESSAGES.signInLike)
    const previous = read()
    const next = applyLike(previous)
    render(button, next)
    button.disabled = true
    const outcome = await sendLike(
      (url, init) => fetch(url, init),
      musicId,
      next.isLiked
    )
    button.disabled = false
    if (outcome.ok) {
      render(button, { isLiked: next.isLiked, count: outcome.likeCount })
      return say('')
    }
    render(button, previous)
    say(
      outcome.status === 401
        ? MUSIC_PAGE_MESSAGES.signInLike
        : MUSIC_PAGE_MESSAGES.likeFailed
    )
  }

  button.addEventListener('click', onClick)
  return () => button.removeEventListener('click', onClick)
}
