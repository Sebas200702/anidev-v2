/**
 * Idle detection of the fullscreen bars.
 *
 * @module domains/player/components/MusicFullscreenBar/use-idle
 */
import { useEffect, useRef, useState } from 'react'

/** `true` after `delayMs` without pointer movement, presses or keys. */
export const useIdle = (delayMs: number): boolean => {
  const [isIdle, setIsIdle] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    const wake = () => {
      setIsIdle(false)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setIsIdle(true), delayMs)
    }
    wake()
    document.addEventListener('pointermove', wake)
    document.addEventListener('pointerdown', wake)
    document.addEventListener('keydown', wake)
    return () => {
      clearTimeout(timer.current)
      document.removeEventListener('pointermove', wake)
      document.removeEventListener('pointerdown', wake)
      document.removeEventListener('keydown', wake)
    }
  }, [delayMs])
  return isIdle
}
