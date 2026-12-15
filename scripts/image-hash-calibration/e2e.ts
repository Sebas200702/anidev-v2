import { readFileSync } from 'node:fs'
import { imageHashRepository } from '../../src/domains/search/repositories/image-hash'
import { computeImageHashes } from '../../src/lib/image-hash'
import { summarize, timed } from './stats'
import type { Sample } from './types'

/** Per-stage latency of the hash step for real query images (sequential). */
export const benchStep = async (samples: Sample[]) => {
  const hash: number[] = []
  const sha: number[] = []
  const near: number[] = []
  const total: number[] = []
  for (const s of samples) {
    const bytes = new Uint8Array(readFileSync(s.file))
    const t0 = performance.now()
    const h = await timed(() => computeImageHashes(bytes))
    const a = await timed(() =>
      imageHashRepository.findBySha256(h.value.sha256)
    )
    const b = await timed(() =>
      imageHashRepository.findNearest({
        phash: h.value.phash,
        dhash: h.value.dhash,
        maxPhashDistance: 8,
        limit: 10,
      })
    )
    hash.push(h.ms)
    sha.push(a.ms)
    near.push(b.ms)
    total.push(performance.now() - t0)
  }
  return {
    computeImageHashes: summarize(hash),
    findBySha256: summarize(sha),
    findNearest: summarize(near),
    total: summarize(total),
  }
}
