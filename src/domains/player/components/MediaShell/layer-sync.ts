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
let frame = 0
let followUntil = 0
let watchFrame = 0

const apply = () => {
  const target = resolveTarget()
  if (!layer || !target) return
  if (document.fullscreenElement === layer) {
    // The browser sizes the fullscreen element itself; drop our offset.
    layer.style.transform = 'none'
    clearScrollLink(layer)
    return
  }
  const scroller = document.getElementById('app')
  const isSettled = layer.dataset.animate === undefined
  if (scroller && isSettled && canLink() && isScrollLinkSupported()) {
    applyScrollLink(
      layer,
      computeScrollLink(target.getBoundingClientRect(), scroller)
    )
    return
  }
  clearScrollLink(layer)
  const box = computeLayerBox(target.getBoundingClientRect())
  layer.style.transform = box.transform
  layer.style.width = box.width
  layer.style.height = box.height
}

const tick = () => {
  frame = 0
  if (!isFrozen) apply()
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
  if (!isFrozen && !document.hidden) apply()
  watchFrame = requestAnimationFrame(watch)
}

/**
 * Schedules a sync on the next frame.
 *
 * @param followMs - Keep syncing every frame for this long (drag, FLIP)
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

/** Stops following the target (route swap in progress). */
export const freezeLayer = (): void => {
  isFrozen = true
}

/** Resumes following after the new page settled. */
export const unfreezeLayer = (): void => {
  isFrozen = false
  requestLayerSync()
}
