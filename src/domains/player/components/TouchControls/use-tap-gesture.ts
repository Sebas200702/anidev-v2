/**
 * Tap gestures on the fullscreen picture.
 *
 * @module domains/player/components/TouchControls/use-tap-gesture
 * @remarks
 * One tap waits out the double-tap window, then reports `onTap`. Two taps on
 * the left or right third seek, and every further tap on that side keeps
 * seeking while the chain lasts. The middle third has no double tap: it sits
 * under the transport buttons. Keyboard activation (`detail === 0`) is a tap.
 */
import { type MouseEvent, useEffect, useRef, useState } from 'react'

const DOUBLE_TAP_MS = 250
const CHAIN_MS = 700

/** Seconds of one double tap, or one press of the ±10 buttons. */
export const SEEK_STEP_SECONDS = 10

/** Direction of a seek: back or forward. */
export type SeekDirection = -1 | 1

type Zone = SeekDirection | 0

const getZone = (event: MouseEvent): Zone => {
  const { left, width } = event.currentTarget.getBoundingClientRect()
  const ratio = width > 0 ? (event.clientX - left) / width : 0.5
  if (ratio < 1 / 3) return -1
  return ratio > 2 / 3 ? 1 : 0
}

/** Seek feedback: the side and the seconds added up so far. */
export interface SeekFlashState {
  direction: SeekDirection
  seconds: number
}

/**
 * @param onTap - Runs for a lone tap
 * @param onSeekBy - Runs with ±{@link SEEK_STEP_SECONDS} per seeking tap
 */
export const useTapGesture = (
  onTap: () => void,
  onSeekBy: (seconds: number) => void
) => {
  const [flash, setFlash] = useState<SeekFlashState | undefined>(undefined)
  const lastZone = useRef<Zone | undefined>(undefined)
  const seconds = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const finish = () => {
    lastZone.current = undefined
    seconds.current = 0
    setFlash(undefined)
  }
  const onClick = (event: MouseEvent) => {
    if (event.detail === 0) return onTap()
    const zone = getZone(event)
    const isRepeat = zone !== 0 && zone === lastZone.current
    clearTimeout(timer.current)
    if (!isRepeat) {
      finish()
      lastZone.current = zone
      timer.current = setTimeout(() => {
        finish()
        onTap()
      }, DOUBLE_TAP_MS)
      return
    }
    seconds.current += SEEK_STEP_SECONDS
    setFlash({ direction: zone, seconds: seconds.current })
    onSeekBy(zone * SEEK_STEP_SECONDS)
    timer.current = setTimeout(finish, CHAIN_MS)
  }
  return { onClick, flash }
}
