/**
 * Prop types of the score mark of a cover.
 *
 * @module shared/components/score-corner/types
 */
import type { HTMLAttributes } from 'astro/types'

export interface ScoreCornerProps extends HTMLAttributes<'span'> {
  /** Score as printed (`9.24`). */
  score: number | string
  /** `sm` for row thumbnails and other small covers. */
  size?: 'lg' | 'sm'
  /** Stepped `corner` (default) or the square `chip` of the card tiles. */
  shape?: 'corner' | 'chip'
}
