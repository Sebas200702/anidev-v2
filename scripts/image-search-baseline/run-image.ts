/** Runs one image through the service with no persistent side effects. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { learnedImageHashRepository } from '../../src/domains/search/repositories/learned-image-hash'
import {
  type ImageSearchDeps,
  imageSearchService,
} from '../../src/domains/search/services/image-search/service'
import { isFranchise } from './franchise'
import type { Row, RowLayer, SampleItem } from './types'

/**
 * No-pollution deps: no result-cache read/write (also covers the feedback
 * token), no learned write-back, no learned hit-count update. Gemini is
 * switched off with `noLlm`.
 */
export const baselineDeps = (noLlm: boolean): ImageSearchDeps => ({
  cacheGet: async () => null,
  cacheSet: async () => {},
  learned: { record: (async () => {}) as never },
  hash: {
    learned: { ...learnedImageHashRepository, incrementHit: async () => {} },
  },
  ...(noLlm ? { llmConfigured: false } : {}),
})

const bucketOf = (layer: string, origin: string | null): RowLayer => {
  if (layer === 'hash')
    return origin === 'learned' ? 'hash_learned' : 'hash_catalog'
  if (layer === 'trace_moe' || layer === 'animetrace' || layer === 'vision_llm')
    return layer
  return 'none'
}

/** Measures one sample image. Never throws. */
export const runImage = async (
  dir: string,
  item: SampleItem,
  noLlm: boolean
): Promise<Row> => {
  const base = { i: item.i, kind: item.kind, truth: item.truth }
  const t0 = performance.now()
  try {
    const bytes = new Uint8Array(readFileSync(join(dir, item.file)))
    const res = await imageSearchService.searchByImage(
      { bytes, mimeType: 'image/jpeg', mode: 'auto' },
      baselineDeps(noLlm)
    )
    const ms = Math.round(performance.now() - t0)
    const top = res.results[0]?.malId ?? null
    const origin = res.hashMatch?.origin ?? null
    return {
      ...base,
      layer: res.layer,
      bucket: top === null ? 'none' : bucketOf(res.layer, origin),
      confident: res.confident,
      layersTried: res.layersTried,
      matchType: res.matchType ?? null,
      hashOrigin: origin,
      top,
      exact: top === item.truth,
      franchise: top !== null && (await isFranchise(item.truth, top)),
      ms,
      geminiCalled: res.layersTried.includes('vision_llm'),
      error: null,
    }
  } catch (err) {
    return {
      ...base,
      layer: 'none',
      bucket: 'none',
      confident: false,
      layersTried: [],
      matchType: null,
      hashOrigin: null,
      top: null,
      exact: false,
      franchise: false,
      ms: Math.round(performance.now() - t0),
      geminiCalled: false,
      error: String(err).slice(0, 200),
    }
  }
}
