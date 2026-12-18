/**
 * Eager trigger for every {@link ImageViewer} on the page.
 *
 * @module shared/components/image-viewer/script
 * @remarks
 * The only code loaded with the page: one delegated click listener. The
 * controller (gestures, keyboard, download) is imported on the first open,
 * and the full-size image is requested only then.
 */
import { isPlainPrimaryClick, toViewerItems } from './items'
import type { ViewerAnchorDescriptor } from './types'

const ANCHOR_SELECTOR = 'a[data-viewer-group]'

const findDialog = (group: string): HTMLDialogElement | undefined =>
  Array.from(
    document.querySelectorAll<HTMLDialogElement>('dialog[data-image-viewer]')
  ).find((dialog) => dialog.dataset.imageViewer === group)

// Filtered gallery tiles sit inside `[hidden]` or are not laid out at all.
const isRendered = (anchor: HTMLElement): boolean =>
  !anchor.closest('[hidden]') && anchor.getClientRects().length > 0

/** The link's own image, once loaded (its blurred placeholder never counts). */
const getPreviewSrc = (anchor: HTMLElement): string | undefined => {
  const image = [...anchor.querySelectorAll('img')].find(
    (candidate) =>
      !candidate.matches('.js-placeholder') &&
      candidate.complete &&
      candidate.naturalWidth > 0
  )
  return image ? image.currentSrc || image.src : undefined
}

const describe = (anchor: HTMLAnchorElement): ViewerAnchorDescriptor => ({
  href: anchor.href,
  title: anchor.dataset.viewerTitle,
  downloadName: anchor.dataset.viewerDownloadName,
  previewSrc: getPreviewSrc(anchor),
  isRendered: isRendered(anchor),
})

const onClick = async (event: MouseEvent) => {
  if (event.defaultPrevented || !isPlainPrimaryClick(event)) return
  if (!(event.target instanceof Element)) return
  const anchor = event.target.closest<HTMLAnchorElement>(ANCHOR_SELECTOR)
  const group = anchor?.dataset.viewerGroup
  if (!anchor || !group) return
  const dialog = findDialog(group)
  // No viewer for this group on the page: let the link open the image.
  if (!dialog) return

  const anchors = Array.from(
    document.querySelectorAll<HTMLAnchorElement>(ANCHOR_SELECTOR)
  ).filter((candidate) => candidate.dataset.viewerGroup === group)
  const { items, index } = toViewerItems(
    anchors.map(describe),
    anchors.indexOf(anchor)
  )
  if (items.length === 0) return

  event.preventDefault()
  const { openViewer } = await import('./controller')
  openViewer({ dialog, items, index, opener: anchor })
}

let disposeCurrent: (() => void) | undefined

const listener = (event: MouseEvent) => void onClick(event)

/**
 * Installs the delegated click listener.
 *
 * @remarks
 * Idempotent: a second call replaces the first listener, so a component and
 * the page hosting lazily swapped content can both call it.
 *
 * @returns A disposer; call it before re-initialising on `astro:page-load`
 */
export const initImageViewers = (): (() => void) => {
  disposeCurrent?.()
  // Capture: the ClientRouter would otherwise navigate to the same-origin
  // image URL before this listener runs.
  document.addEventListener('click', listener, { capture: true })
  const dispose = () =>
    document.removeEventListener('click', listener, { capture: true })
  disposeCurrent = dispose
  return dispose
}
