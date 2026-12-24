/**
 * Reads a music file whole, so its answer says how long it is.
 *
 * @module domains/media/services/music-edge/whole-file
 * @remarks
 * Bun sends every stream without `Content-Length`, whatever the headers say,
 * and the CDN cannot cut ranges out of a file of unknown length. The bytes
 * are only in memory while the CDN takes them.
 */
import type { RawMediaStream } from '@media/types'

/** Larger files would not reach the CDN before its 100 s limit. */
const MAX_BYTES = 80 * 1024 * 1024
const MAX_AT_ONCE = 2

let reading = 0

const readAll = async (
  stream: ReadableStream<Uint8Array>,
  length: number
): Promise<Uint8Array<ArrayBuffer>> => {
  const file = new Uint8Array(length)
  let at = 0
  for await (const chunk of stream) {
    file.set(chunk, at)
    at += chunk.byteLength
  }
  if (at !== length) throw new Error(`Music file cut at ${at} of ${length}`)
  return file
}

/**
 * The bytes of the file, or `undefined` (stream untouched) when it is too
 * large, of unknown length, or enough files are being read already.
 *
 * @throws When the upstream host sends fewer or more bytes than it declared
 */
export const readWholeFile = async (
  media: RawMediaStream
): Promise<Uint8Array<ArrayBuffer> | undefined> => {
  const length = Number(media.contentLength)
  if (!(length > 0 && length <= MAX_BYTES) || reading >= MAX_AT_ONCE)
    return undefined
  reading += 1
  try {
    return await readAll(media.stream, length)
  } finally {
    reading -= 1
  }
}
