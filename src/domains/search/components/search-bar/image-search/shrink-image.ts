/**
 * Fits an oversized upload under the server's byte cap, in the browser.
 *
 * @module domains/search/components/search-bar/image-search/shrink-image
 * @remarks
 * Files within the cap are returned as they are: the server matches image
 * hashes. The constants leaf is imported directly, since the unit barrel also
 * exports server-side parsing.
 */
import { MAX_IMAGE_BYTES } from '@search/utils/image-request/constants'

const MAX_SIDE = 1920
const JPEG_QUALITY = 0.9

/** Message for an image that cannot be brought under the cap. */
export const TOO_LARGE_MESSAGE = `This image is too large. Use one under ${MAX_IMAGE_BYTES / (1024 * 1024)} MB.`

/** JPEG of the bitmap, at most {@link MAX_SIDE} px on its long side. */
function encodeJpeg(bitmap: ImageBitmap): Promise<Blob | null> {
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) return Promise.resolve(null)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
  })
}

/** The file to upload, or `null` when it cannot fit under the cap. */
export async function shrinkImage(file: File): Promise<File | null> {
  if (file.size <= MAX_IMAGE_BYTES) return file
  try {
    const bitmap = await createImageBitmap(file)
    try {
      const blob = await encodeJpeg(bitmap)
      if (!blob || blob.size > MAX_IMAGE_BYTES) return null
      const name = `${file.name.replace(/\.[^.]+$/, '')}.jpg`
      return new File([blob], name, { type: 'image/jpeg' })
    } finally {
      bitmap.close()
    }
  } catch {
    return null
  }
}
