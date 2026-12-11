/**
 * Playable sources of a music track: stored first, else resolved on demand.
 *
 * @module domains/music/services/music-sources/service
 * @remarks
 * A failed or empty resolve leaves a short-lived `music-src-fail:<id>` marker so
 * repeated requests do not hammer the scraper. A scraper 404 means the music
 * row is missing. YouTube/Spotify media is never returned (S2).
 */
import { musicSourceFailureCache } from '@music/cache/music-source-failure'
import { MUSIC_RESOLVE_PATH } from '@music/constants'
import { musicNotFound } from '@music/errors'
import { musicRepository } from '@music/repositories/music'
import { musicVersionRepository } from '@music/repositories/music-version'
import { musicProviderClient } from '../music-provider-client'
import { keepPlayableSources, mapStoredSources } from './helpers'
import type { MusicSource, ScraperMusicSource } from './types'

const getStoredSources = async (musicId: number): Promise<MusicSource[]> => {
  const versions = await musicVersionRepository.findVersionsByMusicId(musicId)
  const versionIds = versions.map((version) => version.versionId)
  const resolutions =
    await musicVersionRepository.findResolutionsByVersionIds(versionIds)
  const versionById = new Map(
    versions.map((version) => [version.versionId, version.version])
  )
  return mapStoredSources(resolutions, versionById)
}

export const musicSourceService = {
  /**
   * Returns the playable sources of a track.
   *
   * @param musicId - Internal music identifier
   * @returns Sources (possibly empty when nothing could be resolved)
   * @throws {MusicNotFoundError} When the track does not exist
   */
  async getSources(musicId: number): Promise<MusicSource[]> {
    const music = await musicRepository.getMusicById(musicId)
    if (!music) throw musicNotFound(musicId)

    const stored = await getStoredSources(musicId)
    if (stored.length > 0) return stored

    if (await musicSourceFailureCache.has(musicId)) return []

    const result = await musicProviderClient.post<{
      sources?: ScraperMusicSource[]
    }>(MUSIC_RESOLVE_PATH, musicId)

    if (result.status === 'not-found') throw musicNotFound(musicId)
    if (result.status === 'failed') {
      await musicSourceFailureCache.mark(musicId)
      return []
    }
    if (result.status === 'disabled') return []
    const sources = keepPlayableSources(result.data.sources ?? [])
    if (sources.length === 0) await musicSourceFailureCache.mark(musicId)
    return sources
  },
}
