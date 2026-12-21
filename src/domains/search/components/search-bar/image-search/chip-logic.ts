/**
 * Shared constants of the image chip and the popover (S27, T37).
 *
 * @module domains/search/components/search-bar/image-search/chip-logic
 */

/** Where the chip's "×" goes: the anime search without the image. */
export const IMAGE_CLEAR_HREF = '/search/anime'

/**
 * Classes of the popover host under the bar: a compact box under the camera
 * button, right-aligned to the bar (never the bar's full width).
 */
export const POPOVER_HOST_CLASS =
  'absolute top-full right-0 z-30 mt-2 w-[min(22rem,100%)] empty:hidden'

/** `window` event the trigger fires so the chip can show the live state. */
export const IMAGE_STATE_EVENT = 'image-search:state'

/** Payload of {@link IMAGE_STATE_EVENT}. */
export type ImageStateDetail = {
  /** A file is being dragged over the bar. */
  dropping: boolean
  /** A search is running. */
  loading: boolean
  /** Object URL of the picked image, while there is one. */
  previewUrl: string | null
}
