/**
 * Pan offset of the paged reader, anchored per page.
 *
 * @module domains/player/components/MangaReader/use-pan
 */
import { type Point, type Size, clampPan } from '@player/utils/manga-zoom'
import { useEffect, useState } from 'react'

/** Pan that shows the top edge of content taller than the viewport. */
export const getTopPan = (
  contentHeight: number,
  viewportHeight: number
): Point => ({
  x: 0,
  y: Math.max(0, (contentHeight - viewportHeight) / 2),
})

/**
 * Pan state: pages taller than the viewport open at their top edge whenever
 * `anchorKey` changes; `update` clamps to the overflow of the given content.
 */
export const usePan = (
  viewport: Size,
  content: Size,
  zoom: number,
  anchorKey: string
) => {
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 })
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-anchor on key
  useEffect(() => {
    setPan(getTopPan(content.height * zoom, viewport.height))
  }, [anchorKey, viewport.height, content.height])
  // An external reset to the fit (bar ticket, minimap pill) must re-anchor too.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only the zoom reset matters
  useEffect(() => {
    if (zoom === 1) setPan(getTopPan(content.height, viewport.height))
  }, [zoom])
  const update = (next: Point, size: Size) =>
    setPan(clampPan(next, viewport, size))
  return { pan, update }
}
