/**
 * Text codec of PostgreSQL `int4multirange` (S29).
 *
 * @module domains/search/repositories/scene-coverage/multirange
 */
import type { CoverageRange } from './types'

/**
 * Parses `{[0,1000),[2000,3000)}` (the canonical form: lower-inclusive,
 * upper-exclusive) into ranges. `{}` and malformed input give `[]`.
 */
export const parseMultirange = (text: string | null): CoverageRange[] => {
  if (!text) return []
  const out: CoverageRange[] = []
  for (const m of text.matchAll(/[[(](-?\d+),(-?\d+)[\])]/g)) {
    out.push({ startMs: Number(m[1]), endMs: Number(m[2]) })
  }
  return out
}
