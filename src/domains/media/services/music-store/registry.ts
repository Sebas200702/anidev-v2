/**
 * The files open right now, and when each is let go.
 *
 * @module domains/media/services/music-store/registry
 */
import type { FetchRun } from './lanes'
import { IDLE_MS, LINGER_MS, MAX_OPEN } from './limits'
import type { MusicFile } from './types'

export interface MusicEntry {
  file: MusicFile
  fetchRun: FetchRun
  /** Its first stretch is already on its way. */
  isOnItsWay: () => boolean
  /** Deletes what an unfinished file left on disk. */
  discard: () => Promise<unknown>
}

const entries = new Map<string, MusicEntry>()

const drop = async (url: string, entry: MusicEntry) => {
  if (entries.get(url) !== entry) return
  entries.delete(url)
  await entry.file.close()
  if (!entry.file.isComplete()) await entry.discard()
}

const isOver = ({ file }: MusicEntry) =>
  file.idleMs() > (file.isComplete() || file.hasFailed() ? LINGER_MS : IDLE_MS)

/** Lets go of finished, failed and forgotten files nobody reads. */
const sweep = () => {
  const unread = [...entries]
    .filter(([, { file }]) => file.readers() === 0)
    .sort(([, a], [, b]) => b.file.idleMs() - a.file.idleMs())
  const excess = Math.max(entries.size - MAX_OPEN, 0)
  unread.forEach(([url, entry], index) => {
    if (index < excess || isOver(entry)) void drop(url, entry)
  })
}

const sweepIn = (ms: number) => setTimeout(sweep, ms + 100).unref?.()

export const musicRegistry = {
  values: () => entries.values(),
  /** The open file of `url`; one that failed is opened again. */
  find(url: string): MusicEntry | undefined {
    const entry = entries.get(url)
    if (!entry?.file.hasFailed()) return entry
    void drop(url, entry)
    return undefined
  },
  add(url: string, entry: MusicEntry): MusicEntry {
    sweep()
    const there = entries.get(url)
    if (there && !there.file.hasFailed()) {
      // Two requests opened it at the same time: one copy is enough.
      void entry.file.close().then(entry.discard)
      return there
    }
    entries.set(url, entry)
    sweepIn(LINGER_MS)
    return entry
  },
  /** A viewer left a file. */
  onLeave() {
    sweepIn(LINGER_MS)
    sweepIn(IDLE_MS)
  },
}
