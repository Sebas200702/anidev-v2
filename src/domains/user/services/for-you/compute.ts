/**
 * Computes the whole set of mixes of one user.
 *
 * @module domains/user/services/for-you/compute
 * @remarks Deterministic for a given state: every builder orders by signal and
 * then id. Mixes under {@link MIX_MIN_TRACKS} tracks are omitted; none left
 * (no history, or nothing to recommend) yields the `popular` fallback.
 */
import { findSeedNames } from '@music/repositories/for-you'
import { MIX_MIN_TRACKS } from './constants'
import { loadContext } from './context'
import { buildAnimeMixes } from './mixes/anime'
import { buildDiscovery } from './mixes/discovery'
import { buildOnRepeat } from './mixes/on-repeat'
import { buildRediscover } from './mixes/rediscover'
import { buildTasteMixes } from './mixes/taste'
import { buildPopular } from './popular'
import type { MixSeed, RawMix, StoredMix, StoredMixSet } from './types'

const withNames = async (mixes: RawMix[]): Promise<StoredMix[]> => {
  const seeds = mixes.flatMap((mix) => (mix.seed ? [mix.seed] : []))
  const idsOf = (type: MixSeed['type']) =>
    seeds.filter((seed) => seed.type === type).map((seed) => seed.id)
  const names = seeds.length
    ? await findSeedNames({
        artistIds: idsOf('artist'),
        genreIds: idsOf('genre'),
        animeIds: idsOf('anime'),
      })
    : undefined
  return mixes.map(({ seed, ...mix }) => ({
    ...mix,
    ...(seed && {
      seed: { ...seed, name: names?.[seed.type].get(seed.id) ?? '' },
    }),
  }))
}

export const computeMixes = async (userId: string): Promise<StoredMixSet> => {
  const ctx = await loadContext(userId)
  const { artistIds, animeIds, genreIds } = ctx.profile
  const hasSignal =
    ctx.stats.length + artistIds.length + animeIds.length + genreIds.length > 0
  const built = hasSignal
    ? (
        await Promise.all([
          buildTasteMixes(ctx),
          buildOnRepeat(ctx),
          buildDiscovery(ctx),
          buildRediscover(ctx),
          buildAnimeMixes(ctx),
        ])
      ).flat()
    : []
  const kept = built.filter((mix) => mix.trackIds.length >= MIX_MIN_TRACKS)
  if (kept.length === 0)
    return { mixes: await withNames([await buildPopular(ctx)]) }
  return { mixes: await withNames(kept) }
}
