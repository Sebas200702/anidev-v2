/**
 * Success rates of scored positive queries, overall and per query variant.
 *
 * @module scripts/scene-index/eval-rates
 */
import type { scoreQuery } from '@lib/scene-fingerprint'

type Score = ReturnType<typeof scoreQuery>

/** Share of queries scoring true on one criterion. */
export interface Rates {
  n: number
  anime: number
  episode: number
  time: number
  recall10: number
}

/** A scored positive: its variant and which provider its frame came from. */
export interface ScoredPositive {
  variant: string
  role: string
  score: Score
}

export const rates = (scores: Score[]): Rates => {
  const share = (k: keyof Score) =>
    scores.length ? scores.filter((s) => s[k]).length / scores.length : 0
  return {
    n: scores.length,
    anime: share('anime'),
    episode: share('episode'),
    time: share('time'),
    recall10: share('recall10'),
  }
}

/** Rates of one variant overall and split by positive source. */
export interface VariantRates {
  all: Rates
  inPass: Rates
  secondary: Rates
}

/** Rates per query variant (`original` is the saved frame itself). */
export const byVariant = (
  rows: ScoredPositive[]
): Record<string, VariantRates> => {
  const out: Record<string, VariantRates> = {}
  for (const v of new Set(rows.map((r) => r.variant))) {
    const mine = rows.filter((r) => r.variant === v)
    const of = (role: string) =>
      rates(mine.filter((r) => r.role === role).map((r) => r.score))
    out[v] = {
      all: rates(mine.map((r) => r.score)),
      inPass: of('primary'),
      secondary: of('secondary'),
    }
  }
  return out
}
