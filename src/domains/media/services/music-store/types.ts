/**
 * Types of the file store.
 *
 * @module domains/media/services/music-store/types
 */
import type { FileHandle } from 'node:fs/promises'
import type { ByteRun } from './units'

/** A stretch being downloaded. */
export interface DownloadRun {
  run: ByteRun
  /** Next byte to arrive. */
  at: number
  controller: AbortController
}

export interface MusicFileOptions {
  handle: FileHandle
  total: number
  mimeType: string
  isComplete?: boolean
  /** A listener waits for bytes nobody downloads. */
  onDemand: () => void
  onComplete: () => Promise<void>
  /** A listener left. */
  onLeave: () => void
}

export interface MusicFile {
  readonly total: number
  readonly mimeType: string
  readers(): number
  /** Time since the last read. */
  idleMs(): number
  isComplete(): boolean
  hasFailed(): boolean
  /** Pause left after a failed download. */
  retryInMs(): number
  /** Bytes ready ahead of the last listener. */
  lead(): number
  /** Next stretch to download, if this file wants one now. */
  claim(): DownloadRun | undefined
  /** Writes the bytes of a download as they come. */
  fill(download: DownloadRun, stream: ReadableStream<Uint8Array>): Promise<void>
  /** Writes the end of the file, asked for apart from the rest. */
  fillTail(stream: Promise<ReadableStream<Uint8Array>>): Promise<void>
  /** Closes a download, whether it worked or not. */
  end(download: DownloadRun, error?: unknown): Promise<void>
  /** Its last listener left halfway, unlike one that only got it ready. */
  isAbandoned(): boolean
  /** Stops its downloads: another file needs the line. */
  yieldLanes(): void
  /** Bytes `[start, end)`, waiting for those still to come. */
  read(start: number, end: number): ReadableStream<Uint8Array>
  close(): Promise<void>
}
