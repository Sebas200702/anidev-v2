/**
 * Types of the add-to-queue picker.
 *
 * @module domains/player/components/QueueAddPicker/types
 */

/** What the picker lists. */
export type PickerNoun = 'episode' | 'chapter'

/** Load state of the list. */
export type PickerStatus = 'loading' | 'ready' | 'error'
