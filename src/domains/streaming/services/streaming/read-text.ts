/**
 * Bounded upstream text reader shared by manifest and storyboard shaping.
 *
 * @module domains/streaming/services/streaming/read-text
 */
import { decodeText } from '@utils/text-encoding'
import { streamUpstreamError } from '@streaming/errors'

/**
 * Buffers an upstream text body under a byte budget.
 *
 * @param response - Upstream response
 * @param maxBytes - Budget for the body
 * @throws {InfraError} `STREAM_UPSTREAM_ERROR` when the body is missing or
 * exceeds the budget
 */
export const readBoundedText = async (
  response: Response,
  maxBytes: number
): Promise<string> => {
  if (!response.body) {
    throw streamUpstreamError({ reason: 'manifest-without-body' })
  }
  const declared = Number(response.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw streamUpstreamError({ reason: 'manifest-over-budget' })
  }
  const chunks: Uint8Array[] = []
  let seen = 0
  for await (const chunk of response.body) {
    seen += chunk.byteLength
    if (seen > maxBytes) {
      throw streamUpstreamError({ reason: 'manifest-over-budget' })
    }
    chunks.push(chunk)
  }
  const merged = new Uint8Array(seen)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  return decodeText(merged)
}
