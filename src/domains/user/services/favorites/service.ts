/**
 * Favourites of a user and the titles offered to choose them from.
 *
 * @module domains/user/services/favorites/service
 */
import { mapAnimeListToCards } from '@anime/mappers/anime-card'
import { animeListService } from '@anime/services/anime-list'
import { mapMangaCard } from '@manga/mappers/manga-mapper'
import { mangaListService } from '@manga/services/manga-service'
import { mapMusicListToCards } from '@music/mappers/music-card'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { musicRelationRepository } from '@music/repositories/music-relation'
import { musicListService } from '@music/services/music-list'
import {
  groupAnimeByMusicId,
  groupArtistsByMusicId,
} from '@music/services/music-list/helpers'
import {
  type FavoriteGroup,
  type FavoriteItem,
  type FavoriteType,
  groupFavorites,
  toAnimeFavorite,
  toMangaFavorite,
  toMusicFavorite,
} from '@user/mappers/favorite-item'
import { favoritesRepository } from '@user/repositories/favorites'

/** Read per group: some repeat in an earlier one and are dropped. */
const POOL = 24
const PER_GROUP = 12
const MAX_GENRE_GROUPS = 3

export type FavoriteIds = Record<FavoriteType, number[]>

const getSongs = async (ids: number[]): Promise<FavoriteItem[]> => {
  if (ids.length === 0) return []
  const [musicList, artists, animeRows] = await Promise.all([
    favoritesRepository.getMusic(ids),
    musicRelationRepository.findArtistsByMusicIds(ids),
    animeMusicRepository.findFirstAnimeByMusicIds(ids),
  ])
  return mapMusicListToCards({
    musicList,
    artistsByMusicId: groupArtistsByMusicId(artists),
    animeByMusicId: groupAnimeByMusicId(animeRows),
  }).map(toMusicFavorite)
}

const popular = { page: 1, limit: POOL, sort: 'popularity' } as const

const animeGroup = async (title: string, genre?: string) => ({
  title,
  items: (
    await animeListService.getAnimeListItems({ ...popular, genre })
  ).value.map(toAnimeFavorite),
})

const mangaGroup = async (title: string, genre?: string) => ({
  title,
  items: (
    await mangaListService.getMangaListItems({ ...popular, genre })
  ).value.map(toMangaFavorite),
})

const musicGroup = async (title: string, type: 'OP' | 'ED') => ({
  title,
  items: (
    await musicListService.getMusicListItems({ ...popular, type })
  ).value.map(toMusicFavorite),
})

const loadGroups = async (
  groups: Promise<FavoriteGroup>[]
): Promise<FavoriteGroup[]> => {
  // One failed shelf must not take the page down: search still works.
  const settled = await Promise.allSettled(groups)
  return groupFavorites(
    settled.flatMap((group) =>
      group.status === 'fulfilled' ? [group.value] : []
    ),
    PER_GROUP
  )
}

export const favoritesService = {
  /** Loads the stored favourites, each list in the order it was picked. */
  async getFavorites(
    ids: FavoriteIds
  ): Promise<Record<FavoriteType, FavoriteItem[]>> {
    const [anime, manga, music] = await Promise.all([
      favoritesRepository.getAnime(ids.anime),
      favoritesRepository.getManga(ids.manga),
      getSongs(ids.music),
    ])
    const sort = (type: FavoriteType, items: FavoriteItem[]) => {
      const byKey = new Map(items.map((item) => [item.key, item]))
      return ids[type].flatMap((id) => byKey.get(`${type}:${id}`) ?? [])
    }
    return {
      anime: sort(
        'anime',
        mapAnimeListToCards({ animeList: anime }).map(toAnimeFavorite)
      ),
      manga: sort('manga', manga.map(mapMangaCard).map(toMangaFavorite)),
      music: sort('music', music),
    }
  },

  /**
   * Loads the shelves of each tab: the most popular, then the ones of the
   * genres the user likes.
   */
  async getSuggestions(
    genres: string[]
  ): Promise<Record<FavoriteType, FavoriteGroup[]>> {
    const liked = genres.slice(0, MAX_GENRE_GROUPS)
    const [anime, manga, music] = await Promise.all([
      loadGroups([
        animeGroup('Most popular'),
        ...liked.map((genre) => animeGroup(genre, genre)),
      ]),
      loadGroups([
        mangaGroup('Most popular'),
        ...liked.map((genre) => mangaGroup(genre, genre)),
      ]),
      loadGroups([
        musicGroup('Openings everyone knows', 'OP'),
        musicGroup('Endings everyone knows', 'ED'),
      ]),
    ])
    return { anime, manga, music }
  },
}
