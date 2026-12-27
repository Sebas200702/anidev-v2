/**
 * Image normalization applied once before any provider call: EXIF rotation,
 * downscale to a bounded long edge and JPEG re-encoding. Also reports the
 * final dimensions (screenshot heuristic) and builds the small LLM variant.
 *
 * @module domains/search/services/image-search/normalize-image
 */

import sharp from 'sharp'
import type { ImageInput } from './types'

/** Maximum long edge (px) of a normalized image. */
export const MAX_IMAGE_EDGE = 1024

/** Maximum long edge (px) of the image sent to the Vision LLM. */
export const LLM_IMAGE_EDGE = 512

/** JPEG quality used for the normalized payload. */
export const NORMALIZED_JPEG_QUALITY = 85

/** Normalized image; dimensions are known only for byte inputs. */
export type NormalizedImage = ImageInput & { width?: number; height?: number }

async function encode(bytes: Uint8Array, edge: number) {
  const { data, info } = await sharp(bytes)
    .rotate()
    .resize({
      width: edge,
      height: edge,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .jpeg({ quality: NORMALIZED_JPEG_QUALITY })
    .toBuffer({ resolveWithObject: true })
  return { bytes: new Uint8Array(data), width: info.width, height: info.height }
}

/**
 * Normalizes `input.bytes` (rotate per EXIF, cap the long edge at
 * {@link MAX_IMAGE_EDGE} without upscaling, encode JPEG) and reports the
 * resulting `width`/`height`. URL inputs pass through unchanged (dimensions
 * unknown). `null` when the bytes cannot be re-encoded, so the original never
 * reaches a third party.
 */
export async function normalizeImageInput(
  input: ImageInput
): Promise<NormalizedImage | null> {
  if (!input.bytes || input.bytes.byteLength === 0) return input
  try {
    const out = await encode(input.bytes, MAX_IMAGE_EDGE)
    return { ...input, ...out, mimeType: 'image/jpeg' }
  } catch {
    return null
  }
}

/**
 * Re-encodes and downscales to {@link LLM_IMAGE_EDGE} for the AI layer only;
 * no metadata survives. `null` when the bytes cannot be re-encoded, so the
 * original never leaves the server. URL inputs have no bytes yet.
 */
export async function downscaleForLlm(
  input: ImageInput
): Promise<ImageInput | null> {
  if (!input.bytes) return input
  try {
    const { bytes } = await encode(input.bytes, LLM_IMAGE_EDGE)
    return { ...input, bytes, mimeType: 'image/jpeg' }
  } catch {
    return null
  }
}
