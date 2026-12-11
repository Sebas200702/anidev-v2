/**
 * 30 s previews of a music track, resolved on demand and cached in Redis.
 *
 * @module domains/music/services/music-preview/service
 * @remarks
 * Previews are try-before-play only (S3): kept apart from playable sources
 * and never persisted, since Deezer URLs expire. A scraper 404 means the
 * music row is missing; a disabled or failed scraper answers an empty list.
 */
import { musicPreviewCache } from '@music/cache/music-preview'
import { MUSIC_PREVIEW_PATH } from '@music/constants'
import { musicNotFound } from '@music/errors'
import { musicRepository } from '@music/repositories/music'
import { musicProviderClient } from '../music-provider-client'
import type { MusicPreview } from './types'

export const musicPreviewService = {
  /**
   * Returns the previews of a track.
   *
   * @param musicId - Internal music identifier
   * @returns Previews (possibly empty)
   * @throws {MusicNotFoundError} When the track does not exist
   */
  async getPreviews(musicId: number): Promise<MusicPreview[]> {
    const music = await musicRepository.getMusicById(musicId)
    if (!music) throw musicNotFound(musicId)

    const cached = await musicPreviewCache.get(musicId)
    if (cached) return cached

    const result = await musicProviderClient.post<{
      previews?: MusicPreview[]
    }>(MUSIC_PREVIEW_PATH, musicId)

    if (result.status === 'not-found') throw musicNotFound(musicId)
    if (result.status === 'disabled') return []
    if (result.status === 'failed') {
      await musicPreviewCache.set(musicId, [], 'failure')
      return []
    }
    const previews = result.data.previews ?? []
    await musicPreviewCache.set(musicId, previews)
    return previews
  },
}
