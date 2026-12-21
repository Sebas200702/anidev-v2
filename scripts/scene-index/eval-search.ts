/**
 * One query against the in-memory index: trace.moe's top frames, merged
 * per file within 5 s.
 *
 * @module scripts/scene-index/eval-search
 */
import { groupMatches, topK, type Hit } from '@lib/scene-fingerprint'
import type { EvalConfig } from './eval-configs'
import { distances } from './eval-distance'
import type { SceneIndex } from './eval-index'
import type { LoadedQuery } from './eval-query'

const TOP_FRAMES = 1000

/** Searches one query: min distance over its variants, top 1000, 5 s groups. */
export const search = (ix: SceneIndex, cfg: EvalConfig, q: LoadedQuery) => {
  const variants = q.desc[cfg.trim]
  const d = distances(ix, cfg.desc, variants[0])
  for (const v of variants.slice(1)) {
    const e = distances(ix, cfg.desc, v)
    for (let r = 0; r < d.length; r++) if (e[r] < d[r]) d[r] = e[r]
  }
  const hits: Hit[] = Array.from(topK(d, TOP_FRAMES), (r) => ({
    file: ix.file[r],
    ptsMs: ix.ptsMs[r],
    distance: d[r],
  }))
  return groupMatches(hits, 5000, 10)
}
