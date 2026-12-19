/**
 * Types of the reader surface hooks.
 *
 * @module domains/player/components/MangaReader/types
 */
import type { TapZone } from '@player/utils/manga-view'
import type { Size } from '@player/utils/manga-zoom'
import type { RefObject } from 'react'

/** Inputs of {@link useZoomPan}. */
export interface ZoomPanOptions {
  viewportRef: RefObject<HTMLElement | null>
  viewport: Size
  /** Size of the fitted page(s) at zoom 1. */
  content: Size
  zoom: number
  /** Changes whenever the page or the fit changes (re-anchors the pan). */
  anchorKey: string
  onZoom: (zoom: number) => void
  onTap: (zone: TapZone) => void
  /** Finished touch swipe with its travel; unused by mouse input. */
  onSwipe?: (deltaX: number, deltaY: number) => void
  getZone: (x: number, width: number) => TapZone
}
