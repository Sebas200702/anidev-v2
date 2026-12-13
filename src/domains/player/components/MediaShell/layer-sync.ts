/**
 * Keeps the media layer on top of its target (dock or mini media) by
 * transform and size only.
 *
 * @module domains/player/components/MediaShell/layer-sync
 * @remarks
 * Media elements are never re-parented: the layer is a fixed element that is
 * moved with `translate3d` and resized, which is GPU-composited and cannot
 * interrupt playback. Reads happen on scroll, resize, mode changes and while
 * the mini-player is dragged or settling (`followMs`), all coalesced into
 * one `requestAnimationFrame`. `freezeLayer` keeps the last rect during a
 * route swap so the layer does not jump while the old dock disappears.
 */

import {
  applyScrollLink,
  clearScrollLink,
  computeScrollLink,
  isScrollLinkSupported,
} from './scroll-link'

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

let layer: HTMLElement | null = null
let canLink: () => boolean = () => false
let resolveTarget: () => HTMLElement | null = () => null
let isFrozen = false
let isHeld = false
let frame = 0
let followUntil = 0
let watchFrame = 0

/**
 * Whether the browser can glue a fixed element to another element's box
 * (CSS anchor positioning), compositor-side and with no JS in the scroll path.
 */
export const isAnchorSupported = (): boolean =>
  typeof CSS !== 'undefined' &&
  CSS.supports('anchor-name: --a') &&
  CSS.supports('top: anchor(top)')

/** Hands the geometry to CSS (`[data-anchored]` in `utilities.css`). */
const applyAnchor = (element: HTMLElement) => {
  clearScrollLink(element)
  element.style.removeProperty('transform')
  element.style.removeProperty('width')
  element.style.removeProperty('height')
  if (element.dataset.anchored === undefined) element.dataset.anchored = ''
}

const apply = () => {
  if (layer && document.fullscreenElement !== layer && canLink()) {
    // Without its dock the anchor would collapse the layer to 0x0: keep the pinned rect.
    if (isAnchorSupported() && resolveTarget()) return applyAnchor(layer)
  }
  const target = resolveTarget()
  if (!layer || !target) return
  if (document.fullscreenElement === layer) {
    // The browser sizes the fullscreen element itself; drop our offset.
    layer.style.transform = 'none'
    clearScrollLink(layer)
    delete layer.dataset.anchored
    return
  }
  const scroller = document.getElementById('app')
  if (scroller && canLink() && isScrollLinkSupported()) {
    applyScrollLink(
      layer,
      computeScrollLink(target.getBoundingClientRect(), scroller)
    )
    return
  }
  clearScrollLink(layer)
  delete layer.dataset.anchored
  const box = computeLayerBox(target.getBoundingClientRect())
  layer.style.transform = box.transform
  layer.style.width = box.width
  layer.style.height = box.height
}

const tick = () => {
  frame = 0
  if (!isFrozen && !isHeld) apply()
  if (performance.now() < followUntil) frame = requestAnimationFrame(tick)
}

/**
 * Re-reads the target every frame while a layer is configured. Scroll and
 * resize events do not cover a layout shift above the dock (an image or a
 * font settling, a banner appearing), and a stale rect leaves the artwork
 * and the video at different boxes.
 */
const watch = () => {
  watchFrame = 0
  if (!layer) return
  if (!isFrozen && !isHeld && !document.hidden) apply()
  watchFrame = requestAnimationFrame(watch)
}

/**
 * Schedules a sync on the next frame.
 *
 * @param followMs - Keep syncing every frame for this long (drag, settle)
 */
export const requestLayerSync = (followMs = 0): void => {
  followUntil = Math.max(followUntil, performance.now() + followMs)
  if (!frame) frame = requestAnimationFrame(tick)
}

/** Registers the layer element and how to find its current target. */
export const configureLayer = (
  element: HTMLElement | null,
  resolver: () => HTMLElement | null,
  isLinkable: () => boolean = () => false
): void => {
  layer = element
  resolveTarget = resolver
  canLink = isLinkable
  if (layer && !watchFrame) watchFrame = requestAnimationFrame(watch)
  requestLayerSync()
}

/** Stops the per-frame follow (tests and teardown). */
export const stopLayer = (): void => {
  if (watchFrame) cancelAnimationFrame(watchFrame)
  watchFrame = 0
  layer = null
}

/** Pins the layer at the rect it has now, detached from any glue. */
const pinLayer = (): void => {
  if (!layer || document.fullscreenElement === layer) return
  // A scroll-linked layer is moved by the old `#app`'s timeline; once that
  // element is replaced the animation drops and the layer would sit at 0,0
  // (over the header) until the new page settles. Pin the rect it has now.
  const { left, top, width, height } = layer.getBoundingClientRect()
  clearScrollLink(layer)
  delete layer.dataset.anchored
  const box = computeLayerBox({ left, top, width, height })
  layer.style.transform = box.transform
  layer.style.width = box.width
  layer.style.height = box.height
}

/** Stops following the target (route swap in progress). */
export const freezeLayer = (): void => {
  isFrozen = true
  pinLayer()
}

/** Pins the layer in place while it fades out before a mode change. */
export const holdLayer = (): void => {
  isHeld = true
  pinLayer()
}

/** Follows the (new) target again; called while the layer is invisible. */
export const releaseLayer = (): void => {
  isHeld = false
  requestLayerSync()
}

/** Resumes following after the new page settled. */
export const unfreezeLayer = (): void => {
  isFrozen = false
  requestLayerSync()
}
