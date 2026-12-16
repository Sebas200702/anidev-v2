/**
 * Lazily loaded controller of the {@link ImageViewer}.
 *
 * @module shared/components/image-viewer/controller
 * @remarks
 * Imported by the trigger on the first open. Every listener lives for one
 * viewing session: they are bound on open and removed on the dialog's
 * `close` event (ESC, close button, backdrop, or a page swap).
 */
import { SCROLL_LOCK_CLASS, VIEWER_MESSAGES } from './constants'
import { downloadItem } from './download'
import { bindGestures } from './gestures'
import {
  formatCounter,
  formatZoom,
  getKeyAction,
  rotateBy,
  stepZoom,
  wrapIndex,
} from './helpers'
import { createImageLoader } from './loader'
import { getViewerRefs } from './refs'
import { createSlider } from './slider'
import type { ViewerAction, ViewerItem } from './types'
import { createViewState, FITTED_VIEW } from './view'

/** What the trigger hands over when an anchor is clicked. */
export interface OpenViewerOptions {
  dialog: HTMLDialogElement
  items: readonly ViewerItem[]
  index: number
  /** Focus returns here when the viewer closes. */
  opener: HTMLElement
}

/** Opens the viewer on `items[index]` and wires it until it closes. */
export const openViewer = (options: OpenViewerOptions): void => {
  const { dialog, items, opener } = options
  const refs = dialog.open ? undefined : getViewerRefs(dialog)
  if (!refs) return
  const { frame, stage, image } = refs
  const view = createViewState(refs)
  let current = options.index

  const announce = (message: string) => {
    refs.status.textContent = message
  }

  const loader = createImageLoader({
    image,
    setState: (state) => {
      frame.dataset.state = state
    },
    onResize: () => view.set({}),
    onError: () => announce(VIEWER_MESSAGES.error),
  })

  const show = (index: number) => {
    current = wrapIndex(index, items.length)
    const item = items[current]
    if (!item) return
    view.set(FITTED_VIEW)
    refs.heading.textContent = item.title
    refs.counter.textContent = formatCounter(current, items.length)
    refs.fallback.href = item.src
    image.alt = item.title
    loader.load(item)
    announce(`${item.title}, image ${current + 1} of ${items.length}`)
  }

  const close = () => dialog.close()

  const zoomBy = (direction: 1 | -1) => {
    view.set({ zoom: stepZoom(view.get().zoom, direction) })
    announce(`Zoom ${formatZoom(view.get().zoom)}`)
  }

  const step = (direction: 1 | -1) => {
    if (items.length < 2) return
    slider.slide(direction)
    show(current + direction)
  }
  const slider = createSlider({
    stage,
    image,
    isEnabled: items.length > 1,
    step,
  })

  const actions: Record<ViewerAction, () => void> = {
    close,
    download: () => {
      const item = items[current]
      if (item) void downloadItem(item)
    },
    prev: () => step(-1),
    next: () => step(1),
    zoomIn: () => zoomBy(1),
    zoomOut: () => zoomBy(-1),
    reset: () => view.set(FITTED_VIEW),
    rotateLeft: () => view.set({ rotation: rotateBy(view.get().rotation, -1) }),
    rotateRight: () => view.set({ rotation: rotateBy(view.get().rotation, 1) }),
  }

  const onButton = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLElement>('[data-viewer-action]')
    const action = button?.dataset.viewerAction as ViewerAction | undefined
    if (action) actions[action]?.()
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const action = getKeyAction(event.key)
    if (!action) return
    event.preventDefault()
    actions[action]()
  }
  const onResize = () => view.set({})

  const disposeGestures = bindGestures({
    stage,
    image,
    getView: view.get,
    setView: view.set,
    setDragging: (isDragging) =>
      image.toggleAttribute('data-dragging', isDragging),
    swipe: slider.drag,
    swipeEnd: slider.release,
    close,
  })
  dialog.addEventListener('click', onButton)
  dialog.addEventListener('keydown', onKey)
  window.addEventListener('resize', onResize)
  document.addEventListener('astro:before-swap', close)

  const onClose = () => {
    disposeGestures()
    dialog.removeEventListener('click', onButton)
    dialog.removeEventListener('keydown', onKey)
    window.removeEventListener('resize', onResize)
    document.removeEventListener('astro:before-swap', close)
    document.documentElement.classList.remove(SCROLL_LOCK_CLASS)
    loader.stop()
    opener.focus()
  }
  dialog.addEventListener('close', onClose, { once: true })

  for (const control of refs.navigation) control.hidden = items.length < 2
  document.documentElement.classList.add(SCROLL_LOCK_CLASS)
  show(current)
  dialog.showModal()
}
