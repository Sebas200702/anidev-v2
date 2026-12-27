/**
 * The tag that names one stored picture in a `/media` URL.
 *
 * @module domains/media/utils/picture-tag/util
 */
import { LARGEST_BACKDROP, READABLE_LOGO } from '@media/constants'

const PICKED_TYPES = new Set<string>([
  READABLE_LOGO.mediaType,
  LARGEST_BACKDROP.mediaType,
])

/**
 * Whether a slot's picture is chosen at request time (readable logo, largest
 * backdrop) instead of being the row at that position.
 */
export const isPickedSlot = (mediaType: string, index = 1): boolean =>
  index <= 1 && PICKED_TYPES.has(mediaType)

/** The tag a URL may carry: none for a slot served through a pick. */
export const toSlotTag = (
  mediaType: string,
  index: number,
  src: string
): string | undefined =>
  isPickedSlot(mediaType, index) ? undefined : toPictureTag(src)

/** 32-bit FNV-1a of the stored `src`, in base 36: short and stable. */
export const toPictureTag = (src: string): string => {
  let hash = 0x811c9dc5
  for (let i = 0; i < src.length; i++) {
    hash = Math.imul(hash ^ (src.codePointAt(i) as number), 0x01000193)
  }
  return (hash >>> 0).toString(36)
}
