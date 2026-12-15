/**
 * Motion state of the settings aside: keeps it mounted through its exit
 * animation and says which side a new level comes from.
 *
 * @module domains/player/components/SettingsAside/use-aside-motion
 */
import { useEffect, useRef, useState } from 'react'

/**
 * Length of the exit animation (`--animate-aside-out`); keep both in step.
 * Under reduced motion the animation is skipped but the aside still stays
 * mounted (inert) this long, which is harmless.
 */
export const ASIDE_EXIT_MS = 160

export interface AsideMotion {
  /** Rendered: open, or still running out. */
  isShown: boolean
  isClosing: boolean
  /** Level to show: the open one, or the last one while closing. */
  view?: string
  direction: 'forward' | 'back'
}

export const useAsideMotion = (
  isOpen: boolean,
  stack: readonly string[]
): AsideMotion => {
  const [isShown, setIsShown] = useState(isOpen)
  const lastView = useRef<string | undefined>(undefined)
  const depth = useRef(0)
  const direction = useRef<'forward' | 'back'>('forward')

  useEffect(() => {
    if (isOpen) {
      setIsShown(true)
      return
    }
    const timer = setTimeout(() => setIsShown(false), ASIDE_EXIT_MS)
    return () => clearTimeout(timer)
  }, [isOpen])

  if (isOpen) {
    if (stack.length !== depth.current)
      direction.current = stack.length > depth.current ? 'forward' : 'back'
    depth.current = stack.length
    lastView.current = stack.at(-1)
  } else {
    depth.current = 0
  }
  return {
    isShown: isOpen || isShown,
    isClosing: !isOpen,
    view: lastView.current,
    direction: direction.current,
  }
}
