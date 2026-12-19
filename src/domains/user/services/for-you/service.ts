/**
 * "For you": per-user mixes computed on request.
 *
 * @module domains/user/services/for-you/service
 * @remarks
 * Never stored (system playlists have no user). The computed set of mixes is
 * cached per user for {@link FOR_YOU_CACHE_TTL_SECONDS} as ids only; the list,
 * the detail and the save routes all read that one entry, so a mix key shown
 * in the list resolves to the same tracks until the TTL ends.
 */
import { filterPublicTracks } from '@music/repositories/for-you'
import { cacheGet, cacheSet } from '@lib/cache'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { playlistService } from '@user/services/playlist'
import { loadTrackCards } from '@user/services/playlist/helpers'
import { computeMixes } from './compute'
import {
  FOR_YOU_CACHE_PREFIX,
  FOR_YOU_CACHE_TTL_SECONDS,
  MIX_DEFAULT_NAMES,
  MIX_PREVIEW_TRACKS,
} from './constants'
import type { MixDetail, MixListItem, StoredMix, StoredMixSet } from './types'

const summarize = ({ trackIds, ...mix }: StoredMix) => ({
  ...mix,
  trackCount: trackIds.length,
})

const loadSet = async (userId: string): Promise<StoredMixSet> => {
  const key = `${FOR_YOU_CACHE_PREFIX}:${userId}`
  const cached = await cacheGet<StoredMixSet>(key)
  if (cached) return cached
  const set = await computeMixes(userId)
  await cacheSet(key, set, { ttlSeconds: FOR_YOU_CACHE_TTL_SECONDS })
  return set
}

const mixNotFound = (mixKey: string) =>
  new DomainError(ErrorCodes.PLAYLIST_NOT_FOUND, 'Mix not found', { mixKey })

const requireMix = async (userId: string, mixKey: string) => {
  const mix = (await loadSet(userId)).mixes.find((m) => m.key === mixKey)
  if (!mix) throw mixNotFound(mixKey)
  return mix
}

/** English default name of a saved mix. */
const defaultName = (mix: StoredMix) =>
  mix.seed
    ? `Mix: ${mix.seed.name || mix.key}`
    : (MIX_DEFAULT_NAMES[mix.kind as keyof typeof MIX_DEFAULT_NAMES] ?? 'Mix')

export const forYouService = {
  /** The mixes of `userId` with their first tracks as music cards. */
  async list(userId: string): Promise<{ mixes: MixListItem[] }> {
    const { mixes } = await loadSet(userId)
    return {
      mixes: await Promise.all(
        mixes.map(async (mix) => ({
          ...summarize(mix),
          previewTracks: await loadTrackCards(
            mix.trackIds.slice(0, MIX_PREVIEW_TRACKS)
          ),
        }))
      ),
    }
  },

  /** @throws 404 `PLAYLIST_NOT_FOUND` when `mixKey` is not in the current set. */
  async getMix(userId: string, mixKey: string): Promise<MixDetail> {
    const mix = await requireMix(userId, mixKey)
    return {
      mix: summarize(mix),
      tracks: await loadTrackCards(mix.trackIds),
    }
  },

  /**
   * Snapshots a mix into a new private playlist of the user (no dedupe: saving
   * twice makes two), through the playlist service's cap-safe paths.
   *
   * Tracks deleted or no longer public since the mix was cached are skipped.
   *
   * @throws 404 unknown mix or no saveable track left, 409 `PLAYLIST_LIMIT_EXCEEDED` at the cap
   */
  async saveMix(userId: string, mixKey: string, name?: string) {
    const mix = await requireMix(userId, mixKey)
    const trackIds = await filterPublicTracks(mix.trackIds)
    if (trackIds.length === 0) throw mixNotFound(mixKey)
    return playlistService.createWithTracks(
      userId,
      name ?? defaultName(mix),
      trackIds
    )
  },
}
