/**
 * Cross-layer merge of catalog candidates (S7): a title confirmed by two
 * layers ranks first and is confident; otherwise the highest-priority
 * confident layer wins; otherwise the highest-priority non-empty layer.
 *
 * @module domains/search/services/image-search/merge
 */

import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import type { AnimeSearchCard } from '@search/services/catalog-search/types'

/** Layer that can contribute catalog candidates. */
export type MergeLayerName = Exclude<
  ImageSearchResult['layer'],
  'none' | 'hash'
>

/** Catalog candidates produced by one layer. */
export type LayerCandidates = {
  layer: MergeLayerName
  confident: boolean
  results: AnimeSearchCard[]
}

/** Merged outcome; `null` from {@link mergeLayerResults} means no candidates. */
export type MergedResult = {
  layer: MergeLayerName
  confident: boolean
  results: AnimeSearchCard[]
}

function dedupe(cards: AnimeSearchCard[]): AnimeSearchCard[] {
  const seen = new Set<number>()
  return cards.filter((card) => {
    if (seen.has(card.malId)) return false
    seen.add(card.malId)
    return true
  })
}

/**
 * Merges candidates. `layers` must be ordered by priority
 * (trace_moe > animetrace > vision_llm); empty layers are ignored.
 */
export function mergeLayerResults(
  layers: LayerCandidates[]
): MergedResult | null {
  const active = layers.filter((l) => l.results.length > 0)
  if (active.length === 0) return null

  const counts = new Map<number, number>()
  for (const l of active) {
    for (const id of new Set(l.results.map((c) => c.malId))) {
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
  }
  const all = dedupe(active.flatMap((l) => l.results))
  const agreed = all.filter((c) => (counts.get(c.malId) ?? 0) >= 2)

  if (agreed.length > 0) {
    const top = agreed[0] as AnimeSearchCard
    const layer = active.find((l) =>
      l.results.some((c) => c.malId === top.malId)
    ) as LayerCandidates
    const rest = all.filter((c) => (counts.get(c.malId) ?? 0) < 2)
    return {
      layer: layer.layer,
      confident: true,
      results: [...agreed, ...rest],
    }
  }

  const confident = active.find((l) => l.confident)
  if (confident) {
    return {
      layer: confident.layer,
      confident: true,
      results: dedupe(confident.results),
    }
  }
  const first = active[0] as LayerCandidates
  return {
    layer: first.layer,
    confident: false,
    results: dedupe(first.results),
  }
}
