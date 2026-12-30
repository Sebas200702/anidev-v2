/**
 * Pure item collection for the {@link ImageViewer} trigger script.
 *
 * @module shared/components/image-viewer/items
 * @remarks
 * Kept apart from the view math so the eagerly loaded trigger stays tiny.
 */
import { clientText } from '@shared/i18n/translate/client'
import { DEFAULT_DOWNLOAD_NAME, DEFAULT_ITEM_TITLE } from './constants'
import type { ClickLike, ViewerAnchorDescriptor, ViewerItem } from './types'

/**
 * Whether a click should open the viewer.
 *
 * @remarks
 * Modified or non-primary clicks (new tab, save link…) stay with the browser.
 */
export const isPlainPrimaryClick = (event: ClickLike): boolean =>
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey

/**
 * File name for a download.
 *
 * @param src - Image URL
 * @param explicit - `data-viewer-download-name`, when the anchor sets one
 */
export const getDownloadName = (src: string, explicit?: string): string => {
  if (explicit) return explicit
  try {
    const segment = new URL(src).pathname.split('/').pop()
    return segment ? decodeURIComponent(segment) : DEFAULT_DOWNLOAD_NAME
  } catch {
    return DEFAULT_DOWNLOAD_NAME
  }
}

/**
 * Builds the viewer list from a group's anchors.
 *
 * @param anchors - The group's anchors in DOM order
 * @param clickedPosition - Position of the clicked anchor in `anchors`
 * @returns The rendered items and the clicked one's index among them (0 when
 * the clicked anchor itself was filtered out)
 */
export const toViewerItems = (
  anchors: readonly ViewerAnchorDescriptor[],
  clickedPosition: number
): { items: ViewerItem[]; index: number } => {
  const items: ViewerItem[] = []
  let index = 0
  anchors.forEach((anchor, position) => {
    if (!anchor.isRendered || !anchor.href) return
    if (position === clickedPosition) index = items.length
    items.push({
      src: anchor.href,
      previewSrc: anchor.previewSrc,
      title: anchor.title || clientText(DEFAULT_ITEM_TITLE),
      downloadName: getDownloadName(anchor.href, anchor.downloadName),
    })
  })
  return { items, index }
}
