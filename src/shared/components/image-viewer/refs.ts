/**
 * DOM lookups for one {@link ImageViewer} dialog.
 *
 * @module shared/components/image-viewer/refs
 */
import type { ViewerAction } from './types'

/** The dialog parts the controller drives. */
export interface ViewerRefs {
  /** Wraps the stage and its overlays; carries `data-state`. */
  frame: HTMLElement
  /** Gesture surface; a press on it (not the image) is a backdrop press. */
  stage: HTMLElement
  image: HTMLImageElement
  heading: HTMLElement
  counter: HTMLElement
  zoom: HTMLElement
  status: HTMLElement
  fallback: HTMLAnchorElement
  buttons: Map<ViewerAction, HTMLButtonElement>
  /** Prev/next controls, hidden when the group has a single image. */
  navigation: HTMLElement[]
}

/**
 * Collects the parts of a viewer dialog.
 *
 * @returns `undefined` when the markup is incomplete
 */
export const getViewerRefs = (
  dialog: HTMLDialogElement
): ViewerRefs | undefined => {
  const find = <T extends Element>(name: string) =>
    dialog.querySelector<T>(`[data-viewer-${name}]`)
  const frame = find<HTMLElement>('frame')
  const stage = find<HTMLElement>('stage')
  const image = find<HTMLImageElement>('image')
  const heading = find<HTMLElement>('heading')
  const counter = find<HTMLElement>('counter')
  const zoom = find<HTMLElement>('zoom')
  const status = find<HTMLElement>('status')
  const fallback = find<HTMLAnchorElement>('fallback')
  if (!frame || !stage || !image || !heading || !counter) return
  if (!zoom || !status || !fallback) return

  const buttons = new Map<ViewerAction, HTMLButtonElement>()
  for (const button of dialog.querySelectorAll<HTMLButtonElement>(
    'button[data-viewer-action]'
  )) {
    buttons.set(button.dataset.viewerAction as ViewerAction, button)
  }
  const navigation = Array.from(
    dialog.querySelectorAll<HTMLElement>('[data-viewer-navigation]')
  )
  return {
    frame,
    stage,
    image,
    heading,
    counter,
    zoom,
    status,
    fallback,
    buttons,
    navigation,
  }
}
