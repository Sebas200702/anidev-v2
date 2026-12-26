/**
 * Types of the upcoming broadcast slots.
 *
 * @module domains/anime/utils/airing-next/types
 */
import type { AiringSlot } from '@anime/types'

/** A weekly slot with the instant of its next broadcast. */
export interface UpcomingSlot extends AiringSlot {
  /** Epoch ms. */
  at: number
}
