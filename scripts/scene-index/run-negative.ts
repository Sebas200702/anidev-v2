/**
 * Negative-frame task of `run.ts`.
 *
 * @module scripts/scene-index/run-negative
 */
import { durationOf, saveNegative } from './queries'
import { resolveSources } from './resolve-source'
import type { Manifest } from './types'

type Guard = (label: string, work: () => Promise<void>) => Promise<void>

/** Cuts the negative frames of one non-indexed anime (idempotent). */
export const negativeTask =
  (negFrames: number, guard: Guard, skip: (why: string) => void) =>
  (n: Manifest['negatives'][number]) =>
  async (): Promise<boolean> => {
    const sources = await resolveSources(n.malId, n.episode)
    if (!sources) {
      skip(`negative ${n.malId} ep${n.episode}: no playable source`)
      return true
    }
    await guard(`negative ${n.malId}`, async () => {
      const dur = await durationOf(sources.primary)
      for (const [i, f] of n.tFracs.slice(0, negFrames).entries())
        await saveNegative(
          n.malId,
          n.episode,
          i,
          Math.round(f * dur * 1000) / 1000,
          sources.primary,
          n.hard
            ? { hard: true, relatedTo: (n.relatedTo ?? []).map((r) => r.malId) }
            : { hard: false, relatedTo: [] }
        )
      console.error(`[neg] ${n.malId} ep${n.episode}`)
    })
    return true
  }
