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
import {
  applyAnchor,
  computeLayerBox,
  isAnchorSupported,
  pinLayerAt,
} from './layer-geometry'

export { computeLayerBox } from './layer-geometry'
export type { LayerBox } from './layer-geometry'

let layer: HTMLElement | null = null
let canLink: () => boolean = () => false
let resolveTarget: () => HTMLElement | null = () => null
let isFrozen = false
let isHeld = false
let frame = 0
let followUntil = 0
let watchFrame = 0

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

const pinLayer = (): void => {
  if (layer) pinLayerAt(layer)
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
