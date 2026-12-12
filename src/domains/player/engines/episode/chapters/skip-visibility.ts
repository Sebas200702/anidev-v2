/**
 * Visibility of the skip ticket (E6): it hides after 5 s and returns on
 * pointer movement while the playhead is still inside the segment.
 *
 * @module domains/player/engines/episode/chapters/skip-visibility
 */
import { SKIP_BUTTON_HIDE_MS } from '@player/constants'

/** Controller handle. */
export interface SkipVisibility {
  /** The playhead entered a skippable segment (or moved to another). */
  enter(segmentKey: string): void
  /** The playhead left every skippable segment. */
  leave(): void
  /** The pointer moved or the viewer tapped the player. */
  pointerMoved(): void
  dispose(): void
}

/**
 * @param onChange - Receives every visibility change
 * @param hideMs - Delay before hiding; defaults to {@link SKIP_BUTTON_HIDE_MS}
 */
export const createSkipVisibility = (
  onChange: (isVisible: boolean) => void,
  hideMs: number = SKIP_BUTTON_HIDE_MS
): SkipVisibility => {
  let current: string | undefined
  let isVisible = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const set = (next: boolean) => {
    if (next === isVisible) return
    isVisible = next
    onChange(next)
  }
  const show = () => {
    clearTimeout(timer)
    set(true)
    timer = setTimeout(() => set(false), hideMs)
  }
  return {
    enter(segmentKey) {
      if (segmentKey === current) return
      current = segmentKey
      show()
    },
    leave() {
      current = undefined
      clearTimeout(timer)
      set(false)
    },
    pointerMoved() {
      if (current !== undefined) show()
    },
    dispose() {
      clearTimeout(timer)
    },
  }
}
