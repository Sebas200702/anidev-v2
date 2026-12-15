/**
 * Artist page use cases: profile, songs and anime.
 *
 * @module domains/music/services/artist-detail/service
 */
import { ANIME_BACKDROP_CANDIDATE_LIMIT } from '@anime/constants'
import { animeBackdropService } from '@anime/services/anime-backdrop'
import { animeRelatedService } from '@anime/services/anime-related'
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import {
  artistDetailCacheKey,
  withArtistDetailCache,
} from '@music/cache/artist-detail'
import { artistNotFound } from '@music/errors'
import { mapArtistDetail } from '@music/mappers/artist-detail'
import { mapMusicListFilters } from '@music/mappers/music-filters'
import { artistAnimeRepository } from '@music/repositories/artist-anime'
import { artistDetailRepository } from '@music/repositories/artist-detail'
import { musicListRepository } from '@music/repositories/music-list'
import { musicListService } from '@music/services/music-list'
import type { ArtistDetail, MusicCard } from '@music/types'
import type { ArtistAnimePage, ArtistPageRequest } from './types'

/** Songs are listed from the most popular anime down. */
const SONGS_SORT = 'popularity'

const loadDetail = async (id: number): Promise<ArtistDetail> => {
  const artist = await artistDetailRepository.getArtist(id)
  if (!artist) throw artistNotFound(id)
  const [stats, years, animeTotal, backdropUrl] = await Promise.all([
    artistDetailRepository.getThemeStats(id),
    artistDetailRepository.getThemeYears(id),
    artistAnimeRepository.count(id),
    animeBackdropService.getScopedBackdropUrl(`artist:${id}`, () =>
      artistAnimeRepository.findAnimeIds(id, {
        page: 1,
        limit: ANIME_BACKDROP_CANDIDATE_LIMIT,
      })
    ),
  ])
  return mapArtistDetail({ artist, stats, years, animeTotal, backdropUrl })
}

/** Coordinates the cached reads of the artist page. */
export const artistDetailService = {
  /**
   * Loads an artist with its counts, facts, links and themes-by-year.
   *
   * @param id - Internal artist id
   * @returns `{ value, isStale }`
   * @throws {DomainError} `MUSIC_NOT_FOUND` for an unknown artist
   * @throws {InfraError} On database failure with no cached copy
   */
  getDetail(id: number): Promise<StaleResult<ArtistDetail>> {
    return withArtistDetailCache(
      artistDetailCacheKey('detail:v3', id),
      CacheTtl.Medium,
      () => loadDetail(id)
    )
  },

  /**
   * Lists one page of the artist's themes, most popular anime first.
   *
   * @param id - Internal artist id
   * @param page - `{ page, limit }`
   * @returns `{ value: { list, total }, isStale }`
   * @throws {InfraError} On database failure with no cached copy
   */
  getSongs(
    id: number,
    { page, limit }: ArtistPageRequest
  ): Promise<StaleResult<{ list: MusicCard[]; total: number }>> {
    return musicListService.getMusicList(
      { page, limit, sort: SONGS_SORT },
      { artistIds: [id] }
    )
  },

  /**
   * The artist's first songs as bare links (id and title), most popular
   * first.
   *
   * @remarks List-only: no total count and no card enrichment (artists,
   * stores, anime), for fixed lists such as the song details page.
   * @param id - Internal artist id
   * @param limit - How many songs
   * @returns `{ value: { id, title }[], isStale }`
   * @throws {InfraError} On database failure with no cached copy
   */
  getSongLinks(
    id: number,
    limit: number
  ): Promise<StaleResult<{ id: number; title: string }[]>> {
    return withArtistDetailCache(
      artistDetailCacheKey('song-links', { id, limit }),
      CacheTtl.Medium,
      async () => {
        const rows = await musicListRepository.getMusicList({
          ...mapMusicListFilters({ page: 1, limit, sort: SONGS_SORT }),
          artistIds: [id],
        })
        return rows.map(({ id: musicId, title }) => ({
          id: musicId,
          title: title ?? '',
        }))
      }
    )
  },

  /**
   * Lists one page of the anime that use a song of the artist, most popular
   * first. Adult anime are left out of the cards and of the total.
   *
   * @param id - Internal artist id
   * @param page - `{ page, limit }`
   * @returns `{ value: { list, total }, isStale }`
   * @throws {InfraError} On database failure with no cached copy
   */
  getAnime(
    id: number,
    page: ArtistPageRequest
  ): Promise<StaleResult<ArtistAnimePage>> {
    return withArtistDetailCache(
      artistDetailCacheKey('anime', { id, ...page }),
      CacheTtl.Medium,
      async () => {
        const [ids, total] = await Promise.all([
          artistAnimeRepository.findAnimeIds(id, page),
          artistAnimeRepository.count(id),
        ])
        return { list: await animeRelatedService.getRelatedCards(ids), total }
      }
    )
  },
}
