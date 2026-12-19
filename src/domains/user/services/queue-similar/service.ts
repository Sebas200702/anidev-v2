/**
 * What plays next when the queue ran out and the viewer chose "Play something
 * similar".
 *
 * @module domains/user/services/queue-similar/service
 * @remarks
 * Similar means sharing a genre with what just played, best scored first. The
 * answer is the same for everybody, so it needs no account. Adult titles never
 * come back. Each answer is cached for a few minutes: the endpoint is public.
 */
import { findTracksBySimilarAnime } from '@music/repositories/for-you'
import { queueSimilarRepository } from '@user/repositories/queue-similar'
import {
  type QueueTitle,
  toAnimeQueueTitle,
  toMangaQueueTitle,
} from '@user/services/queue-next/artwork'
import { cachedQueueAnswer } from '@user/services/queue-next/cache'

/** An anime with the genres of another one. */
export type SimilarAnime = QueueTitle

/** A manga with the genres of another one. */
export type SimilarManga = QueueTitle

/** A song of an anime with the genres of the one the last song came from. */
export interface SimilarTrack {
  musicId: number
  title: string
}

const MAX = 10

const loadAnime = async (malId: number): Promise<SimilarAnime[]> => {
  const rows = await queueSimilarRepository.findSimilarAnime(malId, MAX)
  return rows.map(toAnimeQueueTitle)
}

const loadManga = async (malId: number): Promise<SimilarManga[]> => {
  const rows = await queueSimilarRepository.findSimilarManga(malId, MAX)
  return rows.map(toMangaQueueTitle)
}

const loadMusic = async (musicId: number): Promise<SimilarTrack[]> => {
  const animeId = await queueSimilarRepository.findAnimeIdOfMusic(musicId)
  if (animeId === undefined) return []
  const ids = (await findTracksBySimilarAnime(animeId, MAX + 1)).filter(
    (id) => id !== musicId
  )
  if (ids.length === 0) return []
  const rows = await queueSimilarRepository.findMusicTitles(ids)
  const byId = new Map(rows.map((row) => [row.id, row.title]))
  return ids.slice(0, MAX).flatMap((id) => {
    const title = byId.get(id)
    return title ? [{ musicId: id, title }] : []
  })
}

export const queueSimilarService = {
  /** Anime that share a genre with `malId`, best scored first. */
  forAnime: (malId: number): Promise<SimilarAnime[]> =>
    cachedQueueAnswer('queueSimilar', 'anime', malId, () => loadAnime(malId)),

  /** Manga that share a genre with `malId`, best scored first. */
  forManga: (malId: number): Promise<SimilarManga[]> =>
    cachedQueueAnswer('queueSimilar', 'manga', malId, () => loadManga(malId)),

  /** Playable songs of anime that share a genre with the one of `musicId`. */
  forMusic: (musicId: number): Promise<SimilarTrack[]> =>
    cachedQueueAnswer('queueSimilar', 'music', musicId, () =>
      loadMusic(musicId)
    ),
}
