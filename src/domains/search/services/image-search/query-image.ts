/**
 * The visitor's image as bytes: providers never fetch a URL of ours, so a URL
 * search is downloaded here, through the SSRF-guarded media fetcher.
 *
 * @module domains/search/services/image-search/query-image
 */

import type { AiImage } from '@ai/agents'
import { fetchMediaAsset } from '@media/services/media-fetch'
import { capSignal } from './deadline'
import { downscaleForLlm } from './normalize-image'
import type { ImageInput } from './types'

/** Longest a download may take when no budget says otherwise. */
const DOWNLOAD_TIMEOUT_MS = 2_000

/** `null` without bytes or URL; rejects when the download fails. */
export async function queryImage(
  input: ImageInput,
  signal?: AbortSignal,
  budgetMs = DOWNLOAD_TIMEOUT_MS
): Promise<AiImage | null> {
  if (input.bytes) {
    return { bytes: input.bytes, mediaType: input.mimeType ?? 'image/jpeg' }
  }
  if (!input.url) return null
  const timeoutMs = Math.min(DOWNLOAD_TIMEOUT_MS, budgetMs)
  const { buffer } = await fetchMediaAsset(input.url, {
    signal: capSignal(timeoutMs, signal),
    accept: 'image/jpeg,image/png,image/webp',
  })
  const small = await downscaleForLlm({ bytes: new Uint8Array(buffer) })
  // Without a type the image could not be decoded.
  return small.bytes && small.mimeType
    ? { bytes: small.bytes, mediaType: small.mimeType }
    : null
}
