/**
 * Bounded JSON request-body reading and error responses for
 * {@link withZodValidation}.
 *
 * @module shared/http/read-json-body
 */
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { requestTooLarge } from '@shared/errors/request-errors'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { createErrorResponse } from '@shared/http/create-api-response-util'
import { readBoundedBytes } from '@shared/http/read-bounded-bytes'

export const MAX_REQUEST_BODY_BYTES = 1024 * 1024

export const errorResponse = (error: unknown) => {
  const { payload, headers } = createErrorResponse(error)
  return jsonResponse(payload, headers, payload.status)
}

const invalidJsonError = () =>
  new ValidationError(ErrorCodes.VALIDATION_ERROR, 'Invalid request', {
    issues: [
      {
        code: 'custom',
        path: ['body'],
        message: 'Request body is not valid JSON',
      },
    ],
  })

/** Empty body → `null`; malformed non-empty JSON → {@link ValidationError}. */
export const readBoundedBody = async (request: Request): Promise<unknown> => {
  const bytes = await readBoundedBytes(request, MAX_REQUEST_BODY_BYTES)
  const text = new TextDecoder().decode(bytes)
  if (!text.trim()) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw invalidJsonError()
  }
}

/** `413` response when a declared `Content-Length` is over the cap, else `null`. */
export const rejectOversizedDeclaredBody = (
  request: Request
): Response | null => {
  const contentLengthHeader = request.headers.get('content-length')
  if (contentLengthHeader === null) return null
  const declaredSize = Number(contentLengthHeader)
  if (Number.isFinite(declaredSize) && declaredSize > MAX_REQUEST_BODY_BYTES) {
    return errorResponse(requestTooLarge(MAX_REQUEST_BODY_BYTES))
  }
  return null
}
