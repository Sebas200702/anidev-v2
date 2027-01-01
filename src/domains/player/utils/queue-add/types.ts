/**
 * Rows the add-to-queue picker lists.
 *
 * @module domains/player/utils/queue-add/types
 */

/** One episode of the picker's list. */
export interface PickerEpisode {
  number: number
  title?: string
  imageUrl?: string
}

/** One chapter of the picker's list. */
export interface PickerChapter {
  id: string
  number: number
  language: string
  title?: string
  volume?: number | null
}
