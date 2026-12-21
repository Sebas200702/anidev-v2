/**
 * Container sniffing for proxied media segments.
 *
 * @module domains/streaming/services/streaming/segment-type
 * @remarks Upstream CDNs disguise MPEG-TS segments as `image/jpeg`. Shaka
 * Player (the Chromecast receiver) sends `HEAD`/`GET` to the first segment of
 * a master playlist and guesses the container from `Content-Type`; an image
 * type makes it drop the variant (error 4032). The proxy therefore peeks the
 * first bytes of a disguised segment and sends the real media type, streaming
 * the body unchanged.
 */
import {
  DISGUISE_MIME,
  ISO_BMFF_BOXES,
  SEGMENT_PEEK_BYTES,
  TS_PACKET_SIZE,
  TS_SYNC_BYTE,
} from './constants'

/** The media type of a segment and the body to send (peeked bytes included). */
export interface PeekedSegment {
  mimeType: string
  body: ReadableStream<Uint8Array> | null
}

/**
 * Detects the container of a segment from its leading bytes.
 *
 * @param bytes - The first bytes of the segment
 * @returns `video/mp2t`, `video/mp4` or `audio/aac`; `undefined` when unknown
 */
export const sniffSegmentType = (bytes: Uint8Array): string | undefined => {
  if (bytes.length === 0) return undefined
  // A whole packet is required: a short body such as a 16-byte AES key that
  // happens to start with 0x47 must not be taken for MPEG-TS.
  if (bytes.length >= TS_PACKET_SIZE && bytes[0] === TS_SYNC_BYTE) {
    const hasSecondPacket = bytes.length > TS_PACKET_SIZE
    if (!hasSecondPacket || bytes[TS_PACKET_SIZE] === TS_SYNC_BYTE) {
      return 'video/mp2t'
    }
  }
  if (bytes.length >= 8) {
    const box = String.fromCharCode(...bytes.subarray(4, 8))
    if (ISO_BMFF_BOXES.has(box)) return 'video/mp4'
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0) {
    return 'audio/aac'
  }
  return undefined
}

const concatChunks = (chunks: Uint8Array[]): Uint8Array => {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.length
  }
  return merged
}

/** Status and `Content-Range` of the upstream response being shaped. */
export interface SegmentRange {
  status: number
  contentRange: string | null
}

/**
 * Whether the body starts at the beginning of the segment: a `200`, or a
 * `206` whose range starts at byte 0. Mid-segment bytes are never sniffed.
 */
const startsAtSegmentHead = ({ status, contentRange }: SegmentRange) =>
  status === 200 || (status === 206 && !!contentRange?.startsWith('bytes 0-'))

/**
 * Corrects a disguised segment type by peeking the body.
 *
 * @param body - The upstream body
 * @param upstreamMime - The upstream `Content-Type` (without parameters)
 * @param range - Upstream status/`Content-Range`; omitted means a full body
 * @returns The mime to send and a body replaying the peeked chunks first
 */
export const peekSegmentType = async (
  body: ReadableStream<Uint8Array> | null,
  upstreamMime: string,
  range: SegmentRange = { status: 200, contentRange: null }
): Promise<PeekedSegment> => {
  if (
    !body ||
    !DISGUISE_MIME.test(upstreamMime) ||
    !startsAtSegmentHead(range)
  ) {
    return { mimeType: upstreamMime, body }
  }
  const reader = body.getReader()
  const peeked: Uint8Array[] = []
  let peekedLength = 0
  let isDone = false
  try {
    while (peekedLength < SEGMENT_PEEK_BYTES && !isDone) {
      const result = await reader.read()
      isDone = result.done
      if (result.value) {
        peeked.push(result.value)
        peekedLength += result.value.length
      }
    }
  } catch (error) {
    // Free the upstream body so the failed peek does not pin it locked.
    reader.releaseLock()
    throw error
  }
  const mimeType = sniffSegmentType(concatChunks(peeked)) ?? upstreamMime
  const replay = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of peeked) controller.enqueue(chunk)
      if (isDone) controller.close()
    },
    async pull(controller) {
      if (isDone) return
      const result = await reader.read()
      if (result.done) controller.close()
      else controller.enqueue(result.value)
    },
    cancel: (reason) => reader.cancel(reason),
  })
  return { mimeType, body: replay }
}
