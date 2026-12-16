/**
 * Anime data of an Open Graph card.
 *
 * @module domains/anime/services/og-anime-card/service
 */
import { animeFullCache } from '@anime/cache/anime-full'
import { animeNotFound } from '@anime/errors'
import { mapMusicListToAnimeMusic } from '@anime/mappers/anime-music'
import { ogAnimeCardRepository } from '@anime/repositories/og-anime-card'
import { getMusicByAnimeId } from '@music/services/anime-music'
import { cardFromFull, cardFromRow } from './helpers'
import type { OgAnimeCard } from './types'

const loadMusic = async (malId: number): Promise<OgAnimeCard['music']> => {
  const { value } = await getMusicByAnimeId(malId)
  return {
    openings: mapMusicListToAnimeMusic(value.filter((m) => m.type === 'OP')),
    endings: mapMusicListToAnimeMusic(value.filter((m) => m.type === 'ED')),
  }
}

/**
 * Loads only what a card prints.
 *
 * @remarks A page visit leaves the full payload in Dragonfly; a hit there
 * costs no query. On a miss the card reads one narrow row (anime, genres and
 * studios together) instead of the ten-query full payload, plus the music
 * themes (the page's own cached getter) when `withMusic` asks for them.
 */
export const ogAnimeCardService = {
  /**
   * @param malId - MyAnimeList identifier
   * @param options - `withMusic` loads openings and endings (music tab)
   * @throws {AnimeNotFoundError} Missing or adult anime
   * @throws {InfraError} When the database fails
   */
  async getCard(
    malId: number,
    { withMusic = false }: { withMusic?: boolean } = {}
  ): Promise<OgAnimeCard> {
    const full = await animeFullCache.get(malId)
    if (full) return cardFromFull(full)
    const row = await ogAnimeCardRepository.getCard(malId)
    if (!row) throw animeNotFound(malId)
    const card = cardFromRow(row)
    return withMusic ? { ...card, music: await loadMusic(malId) } : card
  },
}
