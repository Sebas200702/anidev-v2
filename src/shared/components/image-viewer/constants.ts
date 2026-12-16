/**
 * Constants for the shared {@link ImageViewer}.
 *
 * @module shared/components/image-viewer/constants
 */
import type { ViewerAction } from './types'

/** Zoom bounds; 1 is "fit to the viewport". */
export const MIN_ZOOM = 1
export const MAX_ZOOM = 5

/** Zoom change per button press or `+`/`-`. */
export const ZOOM_STEP = 0.5

/** Zoom change per wheel notch (finer than the buttons). */
export const WHEEL_ZOOM_STEP = 0.25

/** Zoom a double click / double tap jumps to from the fitted view. */
export const DOUBLE_TAP_ZOOM = 2.5

/** Max delay between two taps to count as a double tap. */
export const DOUBLE_TAP_MS = 300

/** Pointer travel (px) under which a press still counts as a tap. */
export const TAP_SLOP_PX = 8

/** Horizontal travel (px) of a swipe that changes the image. */
export const SWIPE_PX = 60

/** Duration of the slide between images. */
export const SLIDE_MS = 250

/** Degrees per rotate press. */
export const ROTATION_STEP = 90

/** Title used when an anchor declares none. */
export const DEFAULT_ITEM_TITLE = 'Image'

/** Download file name used when the URL has no usable segment. */
export const DEFAULT_DOWNLOAD_NAME = 'image'

/** Class put on `<html>` while the viewer is open, to lock page scroll. */
export const SCROLL_LOCK_CLASS = 'overflow-hidden'

/** Default accessible name of the dialog. */
export const DEFAULT_VIEWER_LABEL = 'Image viewer'

/** Keyboard shortcuts; ESC is handled by the native dialog. */
export const KEY_ACTIONS: Readonly<Record<string, ViewerAction>> = {
  ArrowRight: 'next',
  ArrowLeft: 'prev',
  '+': 'zoomIn',
  '=': 'zoomIn',
  '-': 'zoomOut',
  _: 'zoomOut',
  '0': 'reset',
  r: 'rotateRight',
  R: 'rotateLeft',
}

/** Accessible names of the icon-only controls. */
export const VIEWER_LABELS: Readonly<Record<ViewerAction, string>> = {
  close: 'Close viewer',
  download: 'Download image',
  prev: 'Previous image',
  next: 'Next image',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  reset: 'Reset view',
  rotateLeft: 'Rotate left',
  rotateRight: 'Rotate right',
}

/** `aria-keyshortcuts` of the controls that have one. */
export const VIEWER_SHORTCUTS: Readonly<Partial<Record<ViewerAction, string>>> =
  {
    close: 'Escape',
    prev: 'ArrowLeft',
    next: 'ArrowRight',
    zoomIn: '+',
    zoomOut: '-',
    reset: '0',
    rotateLeft: 'Shift+R',
    rotateRight: 'R',
  }

/** Visible copy of the stage states. */
export const VIEWER_MESSAGES = {
  loading: 'Loading image…',
  error: 'This image could not be loaded.',
  openOriginal: 'Open the original',
} as const
