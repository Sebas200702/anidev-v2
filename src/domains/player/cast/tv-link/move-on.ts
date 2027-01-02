/**
 * Goes to the next one when the TV's media ended and the page did not: its
 * own way there hangs on the card over a video that is not playing here.
 *
 * @module domains/player/cast/tv-link/move-on
 */

/** Time the page has to move by itself. */
const GRACE_MS = 500

interface Deps {
  /** What the page plays. */
  uid(): string | undefined
  next(): { ask?: string } | undefined
  play(): void
}

export const createMoveOn = ({ uid, next, play }: Deps) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const cancel = () => clearTimeout(timer)
  return {
    cancel,
    ended() {
      cancel()
      const following = next()
      if (!following || following.ask) return
      const over = uid()
      timer = setTimeout(() => {
        if (uid() === over) play()
      }, GRACE_MS)
    },
  }
}
