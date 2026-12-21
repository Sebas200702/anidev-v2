/**
 * Mode and base64 payload decoding of the image search request.
 *
 * @module domains/search/utils/image-request/decode
 */
import {
  type ImageSearchMode,
  imageSearchModeSchema,
} from '@search/schemas/image-search-schema'
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { requestTooLarge } from '@shared/errors/request-errors'
import {
  ALLOWED_IMAGE_MIMES,
  DATA_URL_PREFIX_RE,
  MAX_IMAGE_BYTES,
} from './constants'

export function parseMode(
  rawMode: FormDataEntryValue | null
): ImageSearchMode | undefined {
  if (rawMode === null || rawMode === '') return undefined
  if (typeof rawMode !== 'string') {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'Invalid search mode'
    )
  }
  const parsed = imageSearchModeSchema.safeParse(rawMode)
  if (!parsed.success) {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'Invalid search mode',
      { issues: parsed.error.issues }
    )
  }
  return parsed.data
}

export function decodeBase64Image(
  rawBase64: string,
  explicitMime?: string
): { bytes: Uint8Array; mimeType?: string } {
  const prefixMatch = rawBase64.match(DATA_URL_PREFIX_RE)
  const inferredMime = prefixMatch?.[1]?.toLowerCase()
  const payload = prefixMatch
    ? rawBase64.slice(prefixMatch[0].length)
    : rawBase64

  const mimeType = explicitMime ?? inferredMime
  if (mimeType && !ALLOWED_IMAGE_MIMES.has(mimeType)) {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'Unsupported image type'
    )
  }

  const buffer = Buffer.from(payload, 'base64')
  if (buffer.byteLength === 0) {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'Image payload is empty'
    )
  }
  if (buffer.byteLength > MAX_IMAGE_BYTES) {
    throw requestTooLarge(MAX_IMAGE_BYTES)
  }

  return {
    bytes: new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength),
    mimeType,
  }
}
