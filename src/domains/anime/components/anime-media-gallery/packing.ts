/**
 * Simulates CSS Grid `grid-auto-flow: dense` placement of bento tiles.
 *
 * @module domains/anime/components/anime-media-gallery/packing
 * @remarks
 * The bento order is chosen on the server, but the browser places the tiles.
 * Simulating the dense algorithm lets the gallery trim a summary to a prefix
 * that fills whole rows at every column count it renders.
 */
import { GRID_COLUMNS } from './constants'
import type { TileShape } from './types'

/**
 * Columns × rows a shape spans in a grid with `columns` columns; mirrors
 * {@link TILE_SPAN_CLASSES}.
 */
export const getTileSpan = (
  shape: TileShape,
  columns: number
): [number, number] => {
  // A banner-shaped hero: one wide row on mobile, 4×2 from md.
  if (shape === 'featured') return columns >= 4 ? [4, 2] : [columns, 1]
  if (shape === 'strip') return columns >= 4 ? [4, 1] : [columns, 1]
  if (shape === 'big') return [2, 4]
  if (shape === 'block') return [2, 2]
  if (shape === 'tall') return [1, 2]
  if (shape === 'wide') return [2, 1]
  return [1, 1]
}

/**
 * Counts the empty cells dense auto-placement leaves before the last row.
 *
 * @param shapes - Tile shapes in DOM order
 * @param columns - Grid column count
 * @returns Empty cells within the occupied rows; `0` means no holes
 */
export const countGridHoles = (shapes: TileShape[], columns: number) => {
  const filled = new Set<string>()
  const isFree = (row: number, col: number, [width, height]: number[]) => {
    if (col + width > columns) return false
    for (let r = row; r < row + height; r += 1)
      for (let c = col; c < col + width; c += 1)
        if (filled.has(`${r},${c}`)) return false
    return true
  }
  let rows = 0
  for (const shape of shapes) {
    const span = getTileSpan(shape, columns)
    // Dense packing restarts the search from the first cell for every item.
    for (let cell = 0; ; cell += 1) {
      const row = Math.floor(cell / columns)
      const col = cell % columns
      if (!isFree(row, col, span)) continue
      for (let r = row; r < row + span[1]; r += 1)
        for (let c = col; c < col + span[0]; c += 1) filled.add(`${r},${c}`)
      rows = Math.max(rows, row + span[1])
      break
    }
  }
  return rows * columns - filled.size
}

/** Whether the shapes fill whole rows at every rendered column count. */
export const hasWholeRows = (shapes: TileShape[]): boolean =>
  GRID_COLUMNS.every((columns) => countGridHoles(shapes, columns) === 0)
