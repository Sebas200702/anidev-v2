/**
 * Browser plumbing of the manga page enhancement.
 *
 * @module domains/player/services/enhance/still-io
 */
import type { StillFallbackReason } from './still-status'

/** An outcome retrying cannot change. */
export class FallbackError extends Error {
  constructor(readonly reason: StillFallbackReason) {
    super(reason)
  }
}

export const loadCorsImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('page image failed'))
    image.src = url
  })

export const snapshotUrl = (canvas: HTMLCanvasElement): Promise<string> =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('empty')),
      'image/webp',
      0.95
    )
  )
