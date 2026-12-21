/**
 * Playable sources of a music track, always resolved on demand.
 *
 * @module domains/music/services/music-sources/service
 * @remarks
 * Files are never stored: AnimeThemes sources are resolved through the
 * scraper and kept a day in Dragonfly ({@link musicSourcesCache}). A failed or empty resolve leaves a short-lived `music-src-fail:<id>` marker so
 * repeated requests do not hammer the scraper. A scraper 404 means the music
 * row is missing. YouTube/Spotify media is never returned (S2).
 */
import { musicSourceFailureCache } from '@music/cache/music-source-failure'
import { musicSourcesCache } from '@music/cache/music-sources'
import { MUSIC_RESOLVE_PATH } from '@music/constants'
import { musicNotFound } from '@music/errors'
import { musicRepository } from '@music/repositories/music'
import { musicProviderClient } from '@music/services/music-provider-client'
import { keepPlayableSources } from './helpers'
import type { MusicSource, ScraperMusicSource } from './types'

const inFlight = new Map<number, Promise<MusicSource[]>>()

async function resolveSources(musicId: number): Promise<MusicSource[]> {
  const music = await musicRepository.getMusicById(musicId)
  if (!music) throw musicNotFound(musicId)

  const cached = await musicSourcesCache.get(musicId)
  if (cached) return cached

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
  else await musicSourcesCache.set(musicId, sources)
  return sources
}

export const musicSourceService = {
  /**
   * Returns the playable sources of a track.
   *
   * @param musicId - Internal music identifier
   * @returns Sources (possibly empty when nothing could be resolved)
   * @throws {MusicNotFoundError} When the track does not exist
   */
  getSources(musicId: number): Promise<MusicSource[]> {
    const existing = inFlight.get(musicId)
    if (existing) return existing

    const pending = resolveSources(musicId).finally(() => {
      if (inFlight.get(musicId) === pending) inFlight.delete(musicId)
    })
    inFlight.set(musicId, pending)
    return pending
  },
}
