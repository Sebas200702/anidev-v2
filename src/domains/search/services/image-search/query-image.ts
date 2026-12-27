/**
 * The visitor's image as bytes: providers never fetch a URL of ours, so a URL
 * search is downloaded here. Every image, uploads included, is re-encoded
 * without metadata before it leaves the server.
 *
 * @module domains/search/services/image-search/query-image
 */

import type { AiImage } from '@ai/agents'
import { capSignal } from './deadline'
import { downloadImage } from './download-image'
import { downscaleForLlm } from './normalize-image'
import type { ImageInput } from './types'

/** Longest a download may take when no budget says otherwise. */
const DOWNLOAD_TIMEOUT_MS = 2_000

/**
 * `null` without bytes or URL, or when the image cannot be re-encoded;
 * rejects when the download fails.
 */
export async function queryImage(
  input: ImageInput,
  signal?: AbortSignal,
  budgetMs = DOWNLOAD_TIMEOUT_MS
): Promise<AiImage | null> {
  let bytes = input.bytes
  if (!bytes && input.url) {
    const timeoutMs = Math.min(DOWNLOAD_TIMEOUT_MS, budgetMs)
    bytes = await downloadImage(input.url, capSignal(timeoutMs, signal))
  }
  if (!bytes) return null
  const small = await downscaleForLlm({ bytes })
  return small?.bytes && small.mimeType
    ? { bytes: small.bytes, mediaType: small.mimeType }
    : null
}
