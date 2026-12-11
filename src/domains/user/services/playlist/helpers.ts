/**
 * Helpers of the playlist service.
 *
 * @module domains/user/services/playlist/helpers
 */
import { mapMusicListToCards } from '@music/mappers/music-card'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { musicRepository } from '@music/repositories/music'
import { musicRelationRepository } from '@music/repositories/music-relation'
import { musicStreamRepository } from '@music/repositories/music-stream'
import {
  groupAnimeByMusicId,
  groupArtistsByMusicId,
  groupStreamsByMusicId,
} from '@music/services/music-list/helpers'
import type { MusicCard } from '@music/types'

/**
 * Builds music cards for `musicIds`, keeping that order.
 *
 * @remarks Reuses the music card mapper and the same batch lookups the music
 * list service performs; ids without a music row are skipped.
 */
export const loadTrackCards = async (
  musicIds: number[]
): Promise<MusicCard[]> => {
  if (musicIds.length === 0) return []
  const [rows, artists, streams, animeRows] = await Promise.all([
    musicRepository.findManyByIds(musicIds),
    musicRelationRepository.findArtistsByMusicIds(musicIds),
    musicStreamRepository.findStreamsByMusicIds(musicIds),
    animeMusicRepository.findFirstAnimeByMusicIds(musicIds),
  ])
  const byId = new Map(rows.map((row) => [row.id, row]))
  const musicList = musicIds.flatMap((id) => byId.get(id) ?? [])
  return mapMusicListToCards({
    musicList,
    artistsByMusicId: groupArtistsByMusicId(artists),
    streamsByMusicId: groupStreamsByMusicId(streams),
    animeByMusicId: groupAnimeByMusicId(animeRows),
  })
}

/** True when `proposed` holds exactly the ids of `current`, each once. */
export const isPermutation = (current: number[], proposed: number[]) => {
  if (current.length !== proposed.length) return false
  const expected = new Set(current)
  return (
    new Set(proposed).size === proposed.length &&
    proposed.every((id) => expected.has(id))
  )
}
