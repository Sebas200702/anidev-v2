/**
 * Page-turn animations of the paged reading modes.
 *
 * @module domains/player/utils/manga-animation/util
 */
import type { ReadingDirection } from '@player/engines/manga'

/** Selectable page animation. */
export type PageAnimation = 'none' | 'slide' | 'fade' | 'curl'

/** Animations in menu order. */
export const PAGE_ANIMATIONS: readonly PageAnimation[] = [
  'none',
  'slide',
  'fade',
  'curl',
]

/** Duration of a slide or fade transition. */
export const PAGE_ANIMATION_MS = 260

/** Start state of the entering page, and how long it takes to settle. */
export interface PageMotion {
  durationMs: number
  enterFrom: string
  enterFromOpacity: number
}

const STILL: PageMotion = {
  durationMs: 0,
  enterFrom: 'none',
  enterFromOpacity: 1,
}

/** Effective animation: reduced motion always means none. */
export const resolveAnimation = (
  preference: PageAnimation,
  isReducedMotion: boolean
): PageAnimation => (isReducedMotion ? 'none' : preference)

/**
 * Start state of the page entering after a step.
 *
 * @param step - `next` enters from the reading direction's far side
 */
export const getPageMotion = (
  animation: PageAnimation,
  step: 'next' | 'previous',
  direction: ReadingDirection
): PageMotion => {
  if (animation === 'none') return STILL
  const sign = (direction === 'rtl' ? -1 : 1) * (step === 'next' ? 1 : -1)
  if (animation === 'fade') {
    return {
      durationMs: PAGE_ANIMATION_MS,
      enterFrom: 'none',
      enterFromOpacity: 0,
    }
  }
  if (animation === 'slide') {
    return {
      durationMs: PAGE_ANIMATION_MS,
      enterFrom: `translateX(${sign * 40}%)`,
      enterFromOpacity: 0,
    }
  }
  return {
    durationMs: PAGE_ANIMATION_MS * 2,
    enterFrom: `perspective(1200px) rotateY(${sign * -70}deg)`,
    enterFromOpacity: 0.2,
  }
}

/**
 * Transform of the entering page's first keyframe.
 *
 * @remarks
 * The page is centred and panned by an inline transform; an animation that
 * replaced it would drop the page to the viewport's top-left corner for the
 * duration, so the motion is appended to the base transform instead.
 */
export const composeMotionTransform = (
  base: string,
  enterFrom: string
): string => (enterFrom === 'none' ? base : `${base} ${enterFrom}`)
