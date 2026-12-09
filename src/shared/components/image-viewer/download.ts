/**
 * Download action of the {@link ImageViewer}.
 *
 * @module shared/components/image-viewer/download
 * @remarks
 * Cross-origin images ignore `<a download>`, so the bytes are fetched into a
 * same-origin object URL first. When the host forbids CORS (or the network
 * fails) the original opens in a new tab, where the browser can save it.
 */
import type { ViewerItem } from './types'

const saveBlob = (blob: Blob, fileName: string) => {
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  link.hidden = true
  document.body.append(link)
  link.click()
  link.remove()
  // Revoke after the click has been dispatched to the download manager.
  setTimeout(() => URL.revokeObjectURL(objectUrl), 0)
}

/**
 * Saves the item's full-size image.
 *
 * @returns Whether the file was saved in place (false: opened in a new tab)
 */
export const downloadItem = async (item: ViewerItem): Promise<boolean> => {
  try {
    const response = await fetch(item.src, { mode: 'cors' })
    if (!response.ok) throw new TypeError(`HTTP ${response.status}`)
    saveBlob(await response.blob(), item.downloadName)
    return true
  } catch {
    window.open(item.src, '_blank', 'noopener')
    return false
  }
}
