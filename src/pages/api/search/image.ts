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
import { imageSearchResponseSchema } from '@search/schemas/image-search-schema'
import {
  imageSearchService,
  storeResultForPage,
} from '@search/services/image-search'
import {
  parseJsonInput,
  parseMultipartInput,
  type ParsedImageRequest,
} from '@search/utils/image-request'
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import type { APIRoute } from 'astro'

export {
  ALLOWED_IMAGE_MIMES,
  MAX_IMAGE_BYTES,
} from '@search/utils/image-request'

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
