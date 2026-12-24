/**
 * The downloads of one file, and how they make way for a jump.
 *
 * @module domains/media/services/music-store/downloads
 */
import { MAX_FILE_LANES, NEAR_BYTES } from './limits'
import type { DownloadRun } from './types'
import type { createUnitMap } from './units'

/** Creates the set of downloads over `units`. */
export const createDownloads = (units: ReturnType<typeof createUnitMap>) => {
  const runs = new Set<DownloadRun>()
  /** The end of the file, on its way apart from the rest. */
  let tail: DownloadRun | undefined
  /** Where a listener waits and nothing is about to arrive. */
  const wanted = new Set<number>()

  /** Whether the byte `at` is about to arrive. */
  const isComing = (at: number) =>
    [...runs, ...(tail ? [tail] : [])].some(
      ({ run, at: head }) =>
        run.start <= at && at < run.end && at - head <= NEAR_BYTES
    )

  return {
    setTail(download: DownloadRun | undefined) {
      tail = download
    },
    /**
     * Makes way for a listener waiting at `at`: a download other listeners
     * (at `others`) follow ends there; one nobody follows stops.
     */
    want(at: number, others: number[]): boolean {
      if (isComing(at)) return false
      const start = units.startOf(at)
      if (wanted.has(start)) return false
      wanted.add(start)
      for (const download of runs) {
        const { run, at: head } = download
        const isFollowed = others.some(
          (other) => run.start <= other && other <= head + NEAR_BYTES
        )
        if (!isFollowed) download.controller.abort()
        else if (head < start && start < run.end) {
          units.release({ start, end: run.end })
          run.end = start
        }
        if (!isFollowed) {
          units.release(run)
          runs.delete(download)
        }
      }
      return true
    },
    /** The next stretch: where somebody waits, or on from `position`. */
    claim(position: number): DownloadRun | undefined {
      if (runs.size >= MAX_FILE_LANES) return undefined
      const [from] = wanted
      if (from === undefined && runs.size > 0) return undefined
      if (from !== undefined) wanted.delete(from)
      const run = units.claim(from ?? position)
      if (!run) return undefined
      const download = { run, at: run.start, controller: new AbortController() }
      runs.add(download)
      return download
    },
    end(download: DownloadRun) {
      if (runs.delete(download)) units.release(download.run)
    },
    abortAll() {
      for (const { controller } of runs) controller.abort()
    },
  }
}
