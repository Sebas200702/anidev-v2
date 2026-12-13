/**
 * Lyrics of a music track: stored first, else resolved once and persisted.
 *
 * @module domains/music/services/music-lyrics/service
 * @remarks
 * The DB is the alignment worker's queue: a requested cut that is not aligned
 * yet is answered with the raw lyrics and queued as a `pending` row. A failed
 * or empty resolve leaves a short `music-lyrics-fail:<id>` marker.
 */
import { musicLyricsFailureCache } from '@music/cache/music-lyrics-failure'
import { MUSIC_LYRICS_PATH } from '@music/constants'
import { musicNotFound } from '@music/errors'
import { musicRepository } from '@music/repositories/music'
import { musicLyricsRepository } from '@music/repositories/music-lyrics'
import type { MusicLyricsRow } from '@db/schemas/music-lyrics'
import { musicProviderClient } from '../music-provider-client'
import { lyricsTranslationService } from '../lyrics-translation/instance'
import { enrichLyrics } from './enrich'
import { mapAlignedCut, mapRawLyrics } from './helpers'
import type { MusicLyricsResult, ScraperLyrics } from './types'

const resolveRawLyrics = async (
  musicId: number
): Promise<MusicLyricsRow | undefined> => {
  const stored = await musicLyricsRepository.findLyricsByMusicId(musicId)
  if (stored) return stored
  if (await musicLyricsFailureCache.has(musicId)) return undefined

  const result = await musicProviderClient.post<{
    lyrics: ScraperLyrics | null
  }>(MUSIC_LYRICS_PATH, musicId)
  if (result.status === 'not-found') throw musicNotFound(musicId)
  if (result.status === 'disabled') return undefined
  if (result.status === 'failed' || !result.data.lyrics) {
    await musicLyricsFailureCache.mark(musicId)
    return undefined
  }

  const { lyrics } = result.data
  const row = {
    musicId,
    source: lyrics.source,
    synced: lyrics.synced,
    lrc: lyrics.lrc ?? null,
    plain: lyrics.plain ?? null,
    translationLrc: lyrics.translation ?? null,
    matchScore: lyrics.matchScore ?? null,
    fetchedAt: new Date(),
  }
  await musicLyricsRepository.upsertLyrics(row)
  return row
}

export const musicLyricsService = {
  /**
   * Returns the lyrics of a track, optionally for one playable cut.
   *
   * @param musicId - Internal music identifier
   * @param cutKey - Validated cut key (`version:<id>` / `episode:<a>:<e>:<ms>`)
   * @param lang - Machine translation to add now (`es` / `en`); needs the provider
   * @returns `lyrics: null` when none exist; `cutStatus` when a cut was asked
   * @throws {MusicNotFoundError} When the track does not exist
   */
  async getLyrics(
    musicId: number,
    cutKey?: string,
    lang?: string
  ): Promise<MusicLyricsResult> {
    const result = await this.resolveLyrics(musicId, cutKey)
    if (!result.lyrics) return result
    return {
      ...result,
      lyrics: await enrichLyrics(musicId, result.lyrics, {
        translator: lyricsTranslationService,
        lang,
      }),
    }
  },

  /** Stored or aligned lyrics before enrichment. */
  async resolveLyrics(
    musicId: number,
    cutKey?: string
  ): Promise<MusicLyricsResult> {
    const music = await musicRepository.getMusicById(musicId)
    if (!music) throw musicNotFound(musicId)

    const raw = await resolveRawLyrics(musicId)
    if (!raw) return { lyrics: null }
    if (!cutKey) return { lyrics: mapRawLyrics(raw) }

    const cut = await musicLyricsRepository.findCut(musicId, cutKey)
    if (cut?.status === 'aligned' && cut.lines?.length) {
      return {
        lyrics: mapAlignedCut(cut, raw.source),
        cutStatus: cut.status,
      }
    }
    // A repeated request of a still-pending cut re-queues it as most recent.
    if (!cut || cut.status === 'pending')
      await musicLyricsRepository.upsertPendingCut(musicId, cutKey)
    return {
      lyrics: mapRawLyrics(raw),
      cutStatus: cut?.status ?? 'pending',
    }
  },
}
