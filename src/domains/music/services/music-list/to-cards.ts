/**
 * Music rows as cards.
 *
 * @module domains/music/services/music-list/to-cards
 */
import { mapMusicListToCards } from '@music/mappers/music-card'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { musicRelationRepository } from '@music/repositories/music-relation'
import { musicStreamRepository } from '@music/repositories/music-stream'
import type { musicListRepository } from '@music/repositories/music-list'
import type { MusicCard } from '@music/types'
import {
  groupAnimeByMusicId,
  groupArtistsByMusicId,
  groupStreamsByMusicId,
} from './helpers'

/** Enriches a page of music rows (artists, streams, first anime) into cards. */
export const toCards = async (
  musicList: Awaited<ReturnType<typeof musicListRepository.getMusicList>>
): Promise<MusicCard[]> => {
  if (musicList.length === 0) return []

  const musicIds = musicList.map((m) => m.id)
  const [artists, streams, animeRows] = await Promise.all([
    musicRelationRepository.findArtistsByMusicIds(musicIds),
    musicStreamRepository.findStreamsByMusicIds(musicIds),
    animeMusicRepository.findFirstAnimeByMusicIds(musicIds),
  ])

  return mapMusicListToCards({
    musicList,
    artistsByMusicId: groupArtistsByMusicId(artists),
    streamsByMusicId: groupStreamsByMusicId(streams),
    animeByMusicId: groupAnimeByMusicId(animeRows),
  })
}
