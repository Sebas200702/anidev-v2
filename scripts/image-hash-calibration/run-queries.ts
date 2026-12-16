import { readFileSync } from 'node:fs'
import sharp, { type Metadata } from 'sharp'
import { decide, depFailures } from './decide'
import type { QueryResult, Sample } from './types'
import type { VARIANTS } from './variants'

/** Above this fraction of failing queries the run aborts (stale script). */
const MAX_ERROR_FRACTION = 0.02

/** Runs samples through the real step; counts failures instead of hiding them. */
export const createRunner = () => {
  const results: QueryResult[] = []
  let attempted = 0
  let errored = 0
  const runSample = async (s: Sample, variants: typeof VARIANTS) => {
    const bytes = new Uint8Array(readFileSync(s.file))
    let meta: Metadata
    try {
      meta = await sharp(bytes).metadata()
    } catch {
      return
    }
    for (const v of variants) {
      attempted++
      try {
        const made = await v.make(bytes, meta.width ?? 1, meta.height ?? 1)
        results.push(await decide(s, v.name, made))
      } catch (err) {
        errored++
        if (errored <= 3) console.error('query failed:', err)
      }
    }
  }
  /** Exits non-zero when too many queries or step collaborator calls failed. */
  const assertHealthy = (save: () => void) => {
    const summary = {
      attempted,
      errored,
      depFailures: depFailures.count,
      first: String(depFailures.first ?? ''),
    }
    if (
      errored + depFailures.count > attempted * MAX_ERROR_FRACTION ||
      results.length === 0
    ) {
      save()
      console.error(`FAILED: ${JSON.stringify(summary)}`)
      process.exit(1)
    }
    return summary
  }
  return { results, runSample, assertHealthy }
}
