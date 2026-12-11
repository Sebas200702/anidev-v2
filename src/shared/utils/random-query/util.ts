/**
 * Generic random-query runner: draws params, calls an existing list service,
 * relaxes when the theme is too narrow and samples the result.
 *
 * @module shared/utils/random-query/util
 * @remarks
 * The runner never builds SQL nor caches: `fetch` calls the existing service,
 * so every drawn combination reuses that service's validation and cache key.
 * Variety comes from the draw (which theme) and the sample (which items of
 * the theme's pool), both per request.
 */
import { pickOne, sampleInOrder, type RandomSource } from '@utils/random'
import type { RandomDraw, RandomQueryResult, RandomQuerySpec } from './types'

const serialize = (option: object): string => JSON.stringify(option)

/** Picks one option of a draw, preferring those no sibling query took. */
const pickOption = <P>(
  draw: RandomDraw<P>,
  random: RandomSource,
  used?: Set<string>
): Partial<P> => {
  const fresh = used
    ? draw.options.filter((option) => !used.has(serialize(option)))
    : draw.options
  return pickOne(fresh.length ? fresh : draw.options, random)
}

const merge = <P>(patches: readonly Partial<P>[]): Partial<P> =>
  Object.assign({}, ...patches)

/**
 * Runs one randomised list query.
 *
 * @param spec - Base params, draws, the service call and the sample size
 * @param random - Uniform source (default `Math.random`)
 * @returns The params kept, the drawn theme and the sampled items
 *
 * @remarks
 * Each draw applies with its `chance` and contributes one option. When the
 * service returns fewer than `minItems`, the last applied draw is dropped and
 * the query retried, down to the bare `base`; whatever that returns is used.
 *
 * @example
 * ```typescript
 * const { drawn, items } = await runRandomQuery({
 *   base: { page: 1, limit: 24, sort: 'popularity' },
 *   draws: [{ options: genres }, { options: eras, chance: 0.5 }],
 *   fetch: async (params) => (await animeListService.getAnimeList(params)).value.list,
 *   minItems: 8,
 *   take: 12,
 * })
 * ```
 */
export const runRandomQuery = async <P extends object, R>(
  spec: RandomQuerySpec<P, R>,
  random: RandomSource = Math.random
): Promise<RandomQueryResult<P, R>> => {
  const picks = spec.draws
    .filter((draw) => random() < (draw.chance ?? 1))
    .map((draw) => pickOption(draw, random, spec.used))
  for (const option of picks) spec.used?.add(serialize(option))

  for (let kept = picks.length; ; kept--) {
    const drawn = merge(picks.slice(0, kept))
    const params = { ...spec.base, ...drawn } as P
    const pool = await spec.fetch(params)
    if (pool.length >= spec.minItems || kept === 0) {
      return { params, drawn, items: sampleInOrder(pool, spec.take, random) }
    }
  }
}
