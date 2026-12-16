/**
 * Types for the shared {@link ImageViewer}.
 *
 * @module shared/components/image-viewer/types
 */

/** Props of the `<ImageViewer>` component. */
export interface ImageViewerProps {
  /** Matches the `data-viewer-group` of the anchors this dialog opens. */
  group: string
  /** Accessible name of the dialog; defaults to "Image viewer". */
  label?: string
}

/** One image the viewer can show. */
export interface ViewerItem {
  /** Full-size image URL (the anchor's `href`). */
  src: string
  /** Copy the page already loaded, shown until the full size arrives. */
  previewSrc?: string
  title: string
  downloadName: string
}

/** What the trigger script reads from each `a[data-viewer-group]`. */
export interface ViewerAnchorDescriptor {
  href: string
  title?: string
  downloadName?: string
  previewSrc?: string
  /** False when the anchor is inside `[hidden]` or has no client rects. */
  isRendered: boolean
}

/** The subset of a `MouseEvent` that decides whether to intercept a click. */
export interface ClickLike {
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
}

export interface Point {
  x: number
  y: number
}

export interface Size {
  width: number
  height: number
}

/** Geometry needed to keep a zoomed image from leaving the viewport. */
export interface PanBounds {
  viewport: Size
  /** Rendered size of the image at zoom 1, before rotation. */
  image: Size
  zoom: number
  rotation: number
}

/** The transform the viewer applies to the image. */
export interface ViewTransform {
  pan: Point
  zoom: number
  rotation: number
}

/** Every command a button or a shortcut can trigger. */
export type ViewerAction =
  | 'close'
  | 'download'
  | 'prev'
  | 'next'
  | 'zoomIn'
  | 'zoomOut'
  | 'reset'
  | 'rotateLeft'
  | 'rotateRight'

/** Load state of the image stage, mirrored on `data-state`. */
export type StageState = 'loading' | 'ready' | 'error'
