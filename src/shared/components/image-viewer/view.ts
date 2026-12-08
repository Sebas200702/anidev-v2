/**
 * Transform state of one {@link ImageViewer} session.
 *
 * @module shared/components/image-viewer/view
 * @remarks
 * Owns the pan/zoom/rotation triple and paints it: every change is clamped
 * against the live stage and image size, then written to the image's
 * `transform` and the zoom controls.
 */
import { MAX_ZOOM, MIN_ZOOM } from './constants'
import { clampPan, formatZoom, toTransform } from './helpers'
import type { ViewerRefs } from './refs'
import type { ViewTransform } from './types'

/** Fit-to-viewport, upright, centered. */
export const FITTED_VIEW: ViewTransform = {
  pan: { x: 0, y: 0 },
  zoom: MIN_ZOOM,
  rotation: 0,
}

/** Read/write access to the current transform. */
export interface ViewState {
  get: () => ViewTransform
  /** Merges, clamps and paints. Pass `{}` to re-clamp after a resize. */
  set: (patch: Partial<ViewTransform>) => void
}

/** Creates the transform state for a viewer, starting fitted. */
export const createViewState = (refs: ViewerRefs): ViewState => {
  const { stage, image, buttons } = refs
  let view = FITTED_VIEW

  const render = () => {
    image.style.transform = toTransform(view)
    image.toggleAttribute('data-zoomed', view.zoom > MIN_ZOOM)
    refs.zoom.textContent = formatZoom(view.zoom)
    const zoomIn = buttons.get('zoomIn')
    const zoomOut = buttons.get('zoomOut')
    // `aria-disabled`, not `disabled`: disabling the focused button would drop
    // focus out of the modal. A press at the limit is a clamped no-op anyway.
    zoomIn?.setAttribute('aria-disabled', String(view.zoom >= MAX_ZOOM))
    zoomOut?.setAttribute('aria-disabled', String(view.zoom <= MIN_ZOOM))
  }

  const set = (patch: Partial<ViewTransform>) => {
    const next = { ...view, ...patch }
    const viewport = { width: stage.clientWidth, height: stage.clientHeight }
    const size = { width: image.offsetWidth, height: image.offsetHeight }
    view = {
      ...next,
      pan: clampPan(next.pan, { viewport, image: size, ...next }),
    }
    render()
  }

  return { get: () => view, set }
}
