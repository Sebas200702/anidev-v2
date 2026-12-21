/**
 * Splits a raw RGB24 byte stream into fixed-size frames.
 *
 * @module scripts/scene-index/frame-reader
 */
import { FRAME_BYTES } from './config'

export async function* frames(
  stream: ReadableStream<Uint8Array>
): AsyncGenerator<Uint8Array> {
  let pending = new Uint8Array(0)
  for await (const chunk of stream) {
    const merged = new Uint8Array(pending.length + chunk.length)
    merged.set(pending)
    merged.set(chunk, pending.length)
    let at = 0
    while (merged.length - at >= FRAME_BYTES) {
      yield merged.slice(at, at + FRAME_BYTES)
      at += FRAME_BYTES
    }
    pending = merged.slice(at)
  }
}
