/**
 * Client-side thumbnail of the query image (S27, T37).
 *
 * @module domains/search/components/search-bar/image-search/thumbnail-store
 * @remarks
 * The image is never stored server-side. Before navigating to the results,
 * a downscaled thumbnail (at most 128 px, webp or jpeg data URL) is kept in
 * `sessionStorage` under the result id so the bar can show it. A shared link
 * has none, and the chip falls back to a camera icon. Storage failures
 * (private mode, quota) are swallowed.
 */

/** Longest side of the stored thumbnail, in pixels. */
export const THUMBNAIL_MAX_SIDE = 128

/** The slice of `Storage` used here. */
export type ThumbnailStorage = Pick<Storage, 'getItem' | 'setItem'>

/** `sessionStorage` key of the thumbnail of result `id`. */
export const thumbnailKey = (id: string) => `image-search:thumb:${id}`

const defaultStorage = (): ThumbnailStorage | null => {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

/** Keeps `dataUrl` for result `id`; never throws. */
export function saveThumbnail(
  id: string,
  dataUrl: string,
  storage: ThumbnailStorage | null = defaultStorage()
): void {
  try {
    storage?.setItem(thumbnailKey(id), dataUrl)
  } catch {
    // quota or denied: the chip just falls back to the camera icon
  }
}

/** The thumbnail of result `id`, or `null`; never throws. */
export function readThumbnail(
  id: string,
  storage: ThumbnailStorage | null = defaultStorage()
): string | null {
  try {
    return storage?.getItem(thumbnailKey(id)) ?? null
  } catch {
    return null
  }
}

/** Downscales `file` to a webp (jpeg fallback) data URL; `null` on failure. */
export async function makeThumbnail(file: File): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(
      1,
      THUMBNAIL_MAX_SIDE / Math.max(bitmap.width, bitmap.height)
    )
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas
      .getContext('2d')
      ?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const webp = canvas.toDataURL('image/webp', 0.7)
    return webp.startsWith('data:image/webp')
      ? webp
      : canvas.toDataURL('image/jpeg', 0.7)
  } catch {
    return null
  }
}
