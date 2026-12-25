/**
 * A timer that can be paused and keeps what is left.
 *
 * @module shared/components/toaster/countdown
 */

export const createCountdown = (
  duration: number,
  onEnd: () => void,
  startPaused: boolean
) => {
  let left = duration
  let startedAt = 0
  let handle: ReturnType<typeof setTimeout> | undefined

  const remaining = () =>
    handle === undefined ? left : left - (Date.now() - startedAt)

  const pause = () => {
    if (handle === undefined) return
    left = remaining()
    clearTimeout(handle)
    handle = undefined
  }

  const resume = () => {
    if (handle !== undefined) return
    startedAt = Date.now()
    handle = setTimeout(onEnd, left)
  }

  if (!startPaused) resume()
  return { pause, resume, remaining }
}
