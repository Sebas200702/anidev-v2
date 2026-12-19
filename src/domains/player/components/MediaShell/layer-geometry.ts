/**
 * Geometry helpers for the media layer: pure box mapping and the CSS anchor
 * hand-off.
 *
 * @module domains/player/components/MediaShell/layer-geometry
 */
import { type DriftRect, hasDrifted } from './layer-drift'
import { clearScrollLink } from './scroll-link'

/** Geometry the layer should take. */
export interface LayerBox {
  transform: string
  width: string
  height: string
}

/** Pure mapping from a target rect to the layer's inline geometry. */
export const computeLayerBox = (
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>
): LayerBox => ({
  transform: `translate3d(${rect.left}px, ${rect.top}px, 0)`,
  width: `${rect.width}px`,
  height: `${rect.height}px`,
})

/**
 * Whether the browser can glue a fixed element to another element's box
 * (CSS anchor positioning), compositor-side and with no JS in the scroll path.
 */
export const isAnchorSupported = (): boolean =>
  typeof CSS !== 'undefined' &&
  CSS.supports('anchor-name: --a') &&
  CSS.supports('top: anchor(top)')

/** Hands the geometry to CSS (`[data-anchored]` in `utilities.css`). */
export const applyAnchor = (element: HTMLElement) => {
  clearScrollLink(element)
  element.style.removeProperty('transform')
  element.style.removeProperty('width')
  element.style.removeProperty('height')
  element.dataset.anchored ??= ''
}

/** Places `element` by inline transform and size over `rect`, dropping any glue. */
export const applyBox = (element: HTMLElement, rect: DriftRect): void => {
  clearScrollLink(element)
  delete element.dataset.anchored
  const box = computeLayerBox(rect)
  element.style.transform = box.transform
  element.style.width = box.width
  element.style.height = box.height
}

/** Fullscreen: the browser sizes the element itself, so our offset is dropped. */
export const applyFullscreenBox = (element: HTMLElement): void => {
  element.style.transform = 'none'
  clearScrollLink(element)
  delete element.dataset.anchored
}

/**
 * Pins `layer` at the rect it has now, detached from any glue.
 *
 * @remarks
 * A scroll-linked layer is moved by the old `#app`'s timeline; once that
 * element is replaced the animation drops and the layer would sit at 0,0
 * (over the header) until the new page settles.
 */
export const pinLayerAt = (layer: HTMLElement): void => {
  if (document.fullscreenElement === layer) return
  applyBox(layer, layer.getBoundingClientRect())
}

/** Whether `layer` is drawn away from `target`'s box. */
export const isLayerDrifted = (
  layer: HTMLElement,
  target: HTMLElement
): boolean =>
  hasDrifted(layer.getBoundingClientRect(), target.getBoundingClientRect())
