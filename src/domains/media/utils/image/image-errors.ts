/**
 * Typed failures raised before Sharp decodes untrusted input.
 *
 * @module domains/media/utils/image/image-errors
 */

/**
 * Thrown when an input image exceeds the configured byte-size limit.
 *
 * @remarks
 * Not a {@link BaseError} subclass — callers should catch and map to HTTP 413/400 as appropriate.
 */
export class ImageTooLargeError extends Error {
  /** Maximum allowed input size in bytes (same value passed to the constructor). */
  maxBytes: number

  /**
   * @param maxBytes - Maximum allowed input size in bytes
   */
  constructor(maxBytes: number) {
    super('Image too large')
    this.name = 'ImageTooLargeError'
    this.maxBytes = maxBytes
  }
}

/**
 * Thrown when an empty image buffer reaches the optimizer.
 *
 * @remarks
 * Signals invalid upstream input before Sharp decodes. Callers should map to a
 * 400/404 response as appropriate.
 */
export class EmptyImageError extends Error {
  constructor() {
    super('Empty buffer')
    this.name = 'EmptyImageError'
  }
}
