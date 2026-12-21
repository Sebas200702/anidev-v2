/**
 * Composition of the pilot dataset as found on disk.
 *
 * @module scripts/scene-index/eval-dataset
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { LoadedQuery } from './eval-query'
import type { EpisodeSidecar } from './types'

export interface DatasetSummary {
  fullAnime: number
  distractorAnime: number
  episodes: number
  indexedMinutes: number
  framesDecoded: number
  framesKept: number
  hardsubEpisodes: number
  heights: Record<string, number>
  positivesInPass: number
  positivesSecondary: number
  negatives: number
  negativeAnime: number
  /** Negatives from a not-indexed anime of an indexed franchise. */
  negativesHard: number
  negativeAnimeHard: number
  /** Degraded variant queries (positives only) and their names. */
  variantQueries: number
  variants: string[]
  /** Whether the index sidecars carry scene-change scores. */
  sceneScores: boolean
}

/** Reads every sidecar of `dir/index` and summarizes it with the queries. */
export const summarizeDataset = (
  dir: string,
  queries: LoadedQuery[]
): DatasetSummary => {
  const root = join(dir, 'index')
  const sidecars: EpisodeSidecar[] = []
  for (const mal of existsSync(root) ? readdirSync(root) : [])
    for (const f of readdirSync(join(root, mal)))
      if (f.endsWith('.json'))
        sidecars.push(JSON.parse(readFileSync(join(root, mal, f), 'utf8')))
  const anime = (kind: string) =>
    new Set(sidecars.filter((s) => s.kind === kind).map((s) => s.malId)).size
  const heights: Record<string, number> = {}
  for (const s of sidecars) {
    const h = String(s.variantHeight ?? 'n/a')
    heights[h] = (heights[h] ?? 0) + 1
  }
  const pos = queries.filter(
    (q) => q.truth.kind === 'positive' && !q.truth.variant
  )
  const variantOf = queries.filter((q) => q.truth.variant)
  const neg = queries.filter((q) => q.truth.kind === 'negative')
  const hard = neg.filter((q) => q.truth.negative?.hard)
  return {
    fullAnime: anime('full'),
    distractorAnime: anime('distractor'),
    episodes: sidecars.length,
    indexedMinutes: sidecars.reduce((s, x) => s + x.windowSec, 0) / 60,
    framesDecoded: sidecars.reduce((s, x) => s + x.framesDecoded, 0),
    framesKept: sidecars.reduce((s, x) => s + x.framesKept, 0),
    hardsubEpisodes: sidecars.filter((s) => s.hardsub).length,
    heights,
    positivesInPass: pos.filter((q) => q.truth.source.role === 'primary')
      .length,
    positivesSecondary: pos.filter((q) => q.truth.source.role === 'secondary')
      .length,
    negatives: neg.length,
    negativeAnime: new Set(neg.map((q) => q.truth.source.malId)).size,
    negativesHard: hard.length,
    negativeAnimeHard: new Set(hard.map((q) => q.truth.source.malId)).size,
    variantQueries: variantOf.length,
    variants: [...new Set(variantOf.map((q) => q.truth.variant as string))],
    sceneScores: sidecars.some((s) => 'sceneScores' in s),
  }
}
