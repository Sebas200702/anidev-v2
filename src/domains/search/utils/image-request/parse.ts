/**
 * Body parsing of `POST /api/search/image` (multipart and JSON).
 *
 * @module domains/search/utils/image-request/parse
 */
import { imageSearchJsonRequestSchema } from '@search/schemas/image-search-schema'
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { requestTooLarge } from '@shared/errors/request-errors'
import {
  ALLOWED_IMAGE_MIMES,
  MAX_IMAGE_BYTES,
  MULTIPART_OVERHEAD_BYTES,
} from './constants'
import { decodeBase64Image, parseMode } from './decode'
import type { ParsedImageRequest } from './types'

export async function parseMultipartInput(
  request: Request
): Promise<ParsedImageRequest> {
  const contentLength = Number(request.headers.get('content-length'))
  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_IMAGE_BYTES + MULTIPART_OVERHEAD_BYTES
  ) {
    throw requestTooLarge(MAX_IMAGE_BYTES)
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'Invalid multipart form data'
    )
  }

  const image = formData.get('image')
  if (!(image instanceof File)) {
    throw new ValidationError(ErrorCodes.VALIDATION_ERROR, 'Missing image file')
  }

  if (image.size === 0) {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'Image file is empty'
    )
  }

  if (image.size > MAX_IMAGE_BYTES) {
    throw requestTooLarge(MAX_IMAGE_BYTES)
  }

  if (!ALLOWED_IMAGE_MIMES.has(image.type)) {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'Unsupported image type'
    )
  }

  const mode = parseMode(formData.get('mode'))
  const bytes = new Uint8Array(await image.arrayBuffer())

  return {
    bytes,
    mimeType: image.type,
    mode,
  }
}

export async function parseJsonInput(
  request: Request
): Promise<ParsedImageRequest> {
  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'Invalid JSON request body'
    )
  }

  const parsed = imageSearchJsonRequestSchema.safeParse(rawBody)
  if (!parsed.success) {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'Invalid image search request',
      { issues: parsed.error.issues }
    )
  }

  const { url, base64, mimeType, mode } = parsed.data
  if (base64) {
    const decoded = decodeBase64Image(base64, mimeType)
    return {
      bytes: decoded.bytes,
      mimeType: decoded.mimeType,
      mode,
    }
  }

  return {
    url,
    mimeType,
    mode,
  }
}
