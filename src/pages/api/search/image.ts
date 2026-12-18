/**
 * Reverse anime image search API endpoint.
 *
 * @module pages/api/search/image
 *
 * **Route:** `POST /api/search/image`
 *
 * **Authentication:** Public — no session required.
 *
 * Accepts either `multipart/form-data` (`image` file + optional `mode`) or
 * `application/json` (`url` or `base64`, optional `mimeType` and `mode`).
 *
 * @see {@link imageSearchJsonRequestSchema} — JSON request validation schema
 * @see {@link imageSearchResponseSchema} — response validation schema
 * @see {@link imageSearchService.searchByImage} — 3-layer cascade service
 */
import { withErrorHandling } from '@http/with-error-handling'
import {
  type ImageSearchMode,
  imageSearchJsonRequestSchema,
  imageSearchModeSchema,
  imageSearchResponseSchema,
} from '@search/schemas/image-search-schema'
import {
  type ImageInput,
  imageSearchService,
  storeResultForPage,
} from '@search/services/image-search'
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { requestTooLarge } from '@shared/errors/request-errors'
import type { APIRoute } from 'astro'

/** Maximum accepted image payload size (5 MiB). */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** Accepted image MIME types for reverse image search. */
export const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])

const MULTIPART_OVERHEAD_BYTES = 65_536
const DATA_URL_PREFIX_RE = /^data:([^;,]+);base64,/i

type ParsedImageRequest = ImageInput & { mode?: ImageSearchMode }

function parseMode(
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

function decodeBase64Image(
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

async function parseMultipartInput(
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

async function parseJsonInput(request: Request): Promise<ParsedImageRequest> {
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

/**
 * Runs the 3-layer reverse anime image search cascade for an uploaded image,
 * base64 payload, or public image URL.
 */
export const POST: APIRoute = withErrorHandling(
  async ({ request }) => {
    const contentType = (
      request.headers.get('content-type') ?? ''
    ).toLowerCase()

    let input: ParsedImageRequest
    if (contentType.includes('multipart/form-data')) {
      input = await parseMultipartInput(request)
    } else if (contentType.includes('application/json')) {
      input = await parseJsonInput(request)
    } else {
      throw new ValidationError(
        ErrorCodes.VALIDATION_ERROR,
        'Unsupported Content-Type'
      )
    }

    const result = await imageSearchService.searchByImage(input)
    const id = await storeResultForPage(input.mode ?? 'auto', input, result)
    return {
      data: id ? { ...result, id } : result,
      status: 200,
    }
  },
  { responseSchema: imageSearchResponseSchema }
)
