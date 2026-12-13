/**
 * Container size an enhanced manga page is rendered for.
 *
 * @module domains/player/utils/enhance-container/util
 * @remarks
 * With the `auto` output the enhanced copy is sized to the box that shows it.
 * The box passes through mini-sized rects while the layer moves between
 * modes, so a measure taken then would bake a postage-stamp copy into the
 * page. Boxes under {@link MIN_ENHANCE_SIDE} are "not ready yet" (`null`),
 * and real sizes are rounded up to {@link ENHANCE_BUCKET} so a resize
 * re-renders the page only when it truly changes the output.
 */

/** Smallest box side, in CSS px, worth enhancing for. */
export const MIN_ENHANCE_SIDE = 120

/** Sizes are rounded up to a multiple of this many CSS px. */
export const ENHANCE_BUCKET = 64

/** Width and height of a box. */
export interface ContainerSize {
  width: number
  height: number
}

const bucket = (value: number) =>
  Math.ceil(value / ENHANCE_BUCKET) * ENHANCE_BUCKET

/**
 * @param box - Measured size of the element that shows the page
 * @returns The size to enhance for, or `null` while the box is unmeasured or
 * still mini-sized
 */
export const resolveEnhanceContainer = (
  box: ContainerSize
): ContainerSize | null => {
  if (box.width < MIN_ENHANCE_SIDE || box.height < MIN_ENHANCE_SIDE) return null
  return { width: bucket(box.width), height: bucket(box.height) }
}
