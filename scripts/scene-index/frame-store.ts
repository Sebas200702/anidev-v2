/**
 * Compact binary file of the frames kept for one episode.
 *
 * @module scripts/scene-index/frame-store
 *
 * @remarks
 * Little-endian fixed records of {@link RECORD_BYTES}:
 * `u32 pts_ms | u8[33] colorLayout | u64 phash | u64 dhash`.
 * The JSON sidecar next to it (written last) marks the episode as done.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export const RECORD_BYTES = 4 + 33 + 8 + 8

export interface FrameRecord {
  ptsMs: number
  cl: number[]
  phash: bigint
  dhash: bigint
}

/** Anything that takes kept frames (a writer, or a filter in front of one). */
export type FrameSink = { add(r: FrameRecord): void }

/** Growable writer; call {@link FrameWriter.finish} once. */
export class FrameWriter {
  private buf = Buffer.alloc(RECORD_BYTES * 4096)
  count = 0

  add(r: FrameRecord): void {
    const at = this.count * RECORD_BYTES
    if (at + RECORD_BYTES > this.buf.length) {
      const next = Buffer.alloc(this.buf.length * 2)
      this.buf.copy(next)
      this.buf = next
    }
    this.buf.writeUInt32LE(r.ptsMs, at)
    for (let i = 0; i < 33; i++) this.buf[at + 4 + i] = r.cl[i]
    this.buf.writeBigUInt64LE(r.phash, at + 37)
    this.buf.writeBigUInt64LE(r.dhash, at + 45)
    this.count++
  }

  /** Writes atomically (tmp + rename) and returns the byte size. */
  finish(path: string): number {
    mkdirSync(dirname(path), { recursive: true })
    const bytes = this.buf.subarray(0, this.count * RECORD_BYTES)
    writeFileSync(`${path}.tmp`, bytes)
    renameSync(`${path}.tmp`, path)
    return bytes.length
  }
}

/** Reads a whole episode file back (used by the evaluator). */
export const readFrames = (path: string): FrameRecord[] => {
  const buf = readFileSync(path)
  const out: FrameRecord[] = []
  for (let at = 0; at + RECORD_BYTES <= buf.length; at += RECORD_BYTES)
    out.push({
      ptsMs: buf.readUInt32LE(at),
      cl: Array.from(buf.subarray(at + 4, at + 37)),
      phash: buf.readBigUInt64LE(at + 37),
      dhash: buf.readBigUInt64LE(at + 45),
    })
  return out
}
