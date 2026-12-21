/**
 * Real pilot queries for the banded benchmark: original positives, degraded
 * positives and negatives (pHash/dHash of the fitted frame, trim off).
 *
 * @module scripts/scene-index/pg-bench-banded-queries
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DATA_DIR } from './config'
import { describeQuery } from './eval-query'
import type { HashQuery } from './pg-bench-banded-sql'

const signed = (hi: number, lo: number) =>
  BigInt.asIntN(64, (BigInt(hi) << 32n) | BigInt(lo)).toString()

/**
 * `count` files spread over the sorted list. The offset rotates with the
 * index so a stride that divides the variant cycle (5 kinds per frame) does
 * not pick a single degradation kind.
 */
const spread = <T>(items: T[], count: number): T[] => {
  const n = Math.min(count, items.length)
  return Array.from(
    { length: n },
    (_, i) =>
      items[
        Math.min(items.length - 1, Math.floor((i * items.length) / n) + (i % 5))
      ]
  )
}

const hashes = async (dir: string, files: string[]): Promise<HashQuery[]> => {
  const out: HashQuery[] = []
  for (const f of files) {
    const [d] = (await describeQuery(readFileSync(join(dir, f)))).desc.off
    out.push([signed(d.phashHi, d.phashLo), signed(d.dhashHi, d.dhashLo)])
  }
  return out
}

const jpgs = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith('.jpg'))
        .sort()
    : []

/** Equal thirds of positives, degraded positives and negatives (`total` queries). */
export const sampleQueries = async (total: number) => {
  const each = Math.floor(total / 3)
  const pos = join(DATA_DIR, 'queries', 'positive')
  const neg = join(DATA_DIR, 'queries', 'negative')
  const all = jpgs(pos)
  const originals = await hashes(
    pos,
    spread(
      all.filter((f) => !f.includes('~')),
      each
    )
  )
  const degraded = await hashes(
    pos,
    spread(
      all.filter((f) => f.includes('~')),
      each
    )
  )
  const negatives = await hashes(neg, spread(jpgs(neg), each))
  const pooled = [originals, degraded, negatives]
  return {
    all: pooled.flat(),
    counts: {
      positives: originals.length,
      degraded: degraded.length,
      negatives: negatives.length,
    },
    /** `n` queries keeping the three groups in proportion. */
    pick: (n: number): HashQuery[] =>
      pooled.flatMap((g) => g.slice(0, Math.ceil(n / 3))),
  }
}
