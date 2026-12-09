/**
 * Splits the bento gallery into reveal pages that end on whole rows.
 *
 * @module domains/anime/components/anime-media-gallery/pages
 * @remarks
 * The Media tab renders every tile but shows them a page at a time. A page
 * boundary is only placed where the visible prefix fills whole rows at every
 * column count, so revealing a page never leaves holes in the grid.
 */
import { GRID_COLUMNS } from './constants'
import { countGridHoles } from './packing'
import type { TileShape } from './types'

/** Whether the shapes fill whole rows at every rendered column count. */
export const hasWholeRows = (shapes: TileShape[]): boolean =>
  GRID_COLUMNS.every((columns) => countGridHoles(shapes, columns) === 0)

/**
 * End index of the page that starts at `start`.
 *
 * @returns The longest whole-row prefix within `start + pageSize`; else the
 * nearest whole-row prefix beyond it; else the end of the gallery
 */
const findPageEnd = (shapes: TileShape[], start: number, pageSize: number) => {
  const limit = Math.min(start + pageSize, shapes.length)
  for (let end = limit; end > start; end -= 1)
    if (hasWholeRows(shapes.slice(0, end))) return end
  for (let end = limit + 1; end < shapes.length; end += 1)
    if (hasWholeRows(shapes.slice(0, end))) return end
  return shapes.length
}

/** A tail under half a page joins the page before it ("Show more (1)"). */
const foldShortTail = (end: number, total: number, pageSize: number) =>
  total - end < pageSize / 2 ? total : end

/**
 * Assigns every tile the 1-based page it is revealed on.
 *
 * @param shapes - Tile shapes in bento order
 * @param pageSize - Target tiles per page
 * @returns One page number per tile
 *
 * @example
 * ```typescript
 * assignPages(['featured', 'wide', 'wide', 'wide', 'wide'], 4)
 * // → [1, 1, 1, 2, 2]
 * ```
 */
export const assignPages = (
  shapes: TileShape[],
  pageSize: number
): number[] => {
  const pages: number[] = []
  let start = 0
  let page = 1
  while (start < shapes.length) {
    const end = foldShortTail(
      findPageEnd(shapes, start, pageSize),
      shapes.length,
      pageSize
    )
    pages.push(...Array.from({ length: end - start }, () => page))
    start = end
    page += 1
  }
  return pages
}
