/**
 * Hand-over from the page's static queue markup to the live component.
 *
 * @module domains/player/components/QueueColumn/use-hand-over
 */
import { useLayoutEffect, useState } from 'react'
import { removeQueuePrerender } from './prerender'

/** How long the static markup waits for the shell to queue the page seed. */
export const HAND_OVER_GRACE_MS = 1500

/**
 * Whether the live component should render. The page's static copy (same
 * view) stays until the live queue has upcoming rows, since the shell queues
 * the page's next episodes / chapters right after hydration, or until a
 * grace period ends; then it is removed. Rendering nothing meanwhile keeps
 * the two from showing at once.
 */
export const useHandOver = (
  selector: string,
  hasUpcoming: boolean
): boolean => {
  const [hasStatic] = useState(
    () => typeof document !== 'undefined' && !!document.querySelector(selector)
  )
  const [isGraceOver, setIsGraceOver] = useState(!hasStatic)
  const isLive = hasUpcoming || isGraceOver
  useLayoutEffect(() => {
    if (isLive) {
      removeQueuePrerender(document, selector)
      return
    }
    const timer = setTimeout(() => setIsGraceOver(true), HAND_OVER_GRACE_MS)
    return () => clearTimeout(timer)
  }, [isLive, selector])
  return isLive
}
