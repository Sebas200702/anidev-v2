/**
 * Byte-budget guards for proxied media payloads.
 *
 * @module domains/media/services/media-fetch/byte-budget
 */
import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

/** Maximum proxied raw payload in bytes (25 MiB). */
export const MAX_RAW_MEDIA_BYTES = 25 * 1024 * 1024

/**
 * Wraps an upstream byte stream with a budget guard.
 *
 * @param stream - Upstream response body
 * @param maxBytes - Budget in bytes
 * @param mediaUrl - Source URL for error context
 * @returns The same bytes unless the budget is exceeded, aborting the stream
 */
export const withByteBudget = (
  stream: ReadableStream<Uint8Array>,
  maxBytes: number,
  mediaUrl: string
): ReadableStream<Uint8Array> => {
  let seen = 0
  return stream.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        seen += chunk.byteLength
        if (seen > maxBytes) {
          controller.error(
            new InfraError(
              ErrorCodes.EXTERNAL_API_ERROR,
              'Media payload exceeds byte budget',
              { url: mediaUrl, size: seen }
            )
          )
          return
        }
        controller.enqueue(chunk)
      },
    })
  )
}

/**
 * Reads a response body into a buffer without ever holding more than the budget.
 *
 * @param response - Upstream response
 * @param maxBytes - Budget in bytes
 * @param mediaUrl - Source URL for error context
 * @returns The full body
 * @throws {InfraError} When `Content-Length` or the bytes read exceed the budget
 */
export const readBoundedBody = async (
  response: Response,
  maxBytes: number,
  mediaUrl: string
): Promise<Buffer> => {
  const overBudget = (size: number) =>
    new InfraError(
      ErrorCodes.EXTERNAL_API_ERROR,
      'Media payload exceeds byte budget',
      { url: mediaUrl, size }
    )

  const declared = Number(response.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > maxBytes) {
    await response.body?.cancel().catch(() => {})
    throw overBudget(declared)
  }

  if (!response.body) return Buffer.alloc(0)

  const chunks: Uint8Array[] = []
  let seen = 0
  // Leaving the loop early (the throw) cancels the stream via its iterator.
  for await (const chunk of response.body) {
    seen += chunk.byteLength
    if (seen > maxBytes) throw overBudget(seen)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
