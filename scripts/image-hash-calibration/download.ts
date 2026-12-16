import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pool } from './stats'
import type { Sample } from './types'

const TIMEOUT_MS = 15_000
const CONCURRENCY = 16

/** Downloads every sample into `dir`; returns the ones that succeeded. */
export const downloadAll = async (
  samples: Omit<Sample, 'file'>[],
  dir: string
) => {
  mkdirSync(dir, { recursive: true })
  const ok: Sample[] = []
  let failed = 0
  await pool(samples, CONCURRENCY, async (s) => {
    // Keyed by URL: an index-keyed name served stale bytes from earlier runs.
    const file = join(
      dir,
      `${s.group}-${createHash('sha1').update(s.src).digest('hex')}.bin`
    )
    try {
      if (!existsSync(file)) {
        const res = await fetch(s.src, {
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })
        if (!res.ok) throw new Error(`http ${res.status}`)
        writeFileSync(file, new Uint8Array(await res.arrayBuffer()))
      }
      ok.push({ ...s, file })
    } catch {
      failed++
    }
  })
  return { ok, failed }
}
