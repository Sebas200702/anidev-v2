/**
 * Artist page use cases: profile, songs and anime.
 *
 * @module domains/music/services/artist-detail/service
 */
import { ANIME_BACKDROP_CANDIDATE_LIMIT } from '@anime/constants'
import { animeBackdropService } from '@anime/services/anime-backdrop'
import { animeRelatedService } from '@anime/services/anime-related'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { findPictureCredit } from '@media/services/picture-credit'
import { notableWorksRepository } from '@people/repositories/notable-works'
import { toAwards } from '@people/utils/awards'
import { namesWorks, workHrefs } from '@people/utils/notable-works'
import { artistAnimeCache, artistDetailCache } from '@music/cache/artist-detail'
import { artistNotFound } from '@music/errors'
import { mapArtistDetail } from '@music/mappers/artist-detail'
import { artistAnimeRepository } from '@music/repositories/artist-anime'
import { artistFactsRepository } from '@music/repositories/artist-facts'
import { artistDetailRepository } from '@music/repositories/artist-detail'
import { artistMergeRepository } from '@music/repositories/artist-merge'
import { musicListService } from '@music/services/music-list'
import type { ArtistDetail, MusicCard } from '@music/types'
import type { ArtistAnimePage, ArtistPageRequest } from './types'

/** Songs are listed from the most popular anime down. */
const SONGS_SORT = 'popularity'

/** A merged duplicate answers as the artist kept in its place. */
const loadDetail = async (requested: number): Promise<ArtistDetail> => {
  const id = (await artistMergeRepository.getKeptId(requested)) ?? requested
  const artist = await artistDetailRepository.getArtist(id)
  if (!artist) throw artistNotFound(id)
  const [
    stats,
    years,
    animeTotal,
    backdropUrl,
    links,
    facts,
    ids,
    memberships,
  ] = await Promise.all([
    artistDetailRepository.getThemeStats(id),
    artistDetailRepository.getThemeYears(id),
    artistAnimeRepository.count(id),
    animeBackdropService.getScopedBackdropUrl(`artist:${id}`, () =>
      artistAnimeRepository.findAnimeIds(id, {
        page: 1,
        limit: ANIME_BACKDROP_CANDIDATE_LIMIT,
      })
    ),
    artistDetailRepository.getLinks(id),
    artistFactsRepository.getFacts(id),
    artistFactsRepository.getExternalIds(id),
    artistFactsRepository.getMemberships(id),
  ])
  const detail = mapArtistDetail({
    artist,
    stats,
    years,
    animeTotal,
    backdropUrl,
    links,
    facts,
    externalIds: ids,
    memberships,
  })
  const awards = facts.filter((fact) => fact.kind === 'award')
  const credits =
    detail.person && namesWorks(awards)
      ? await notableWorksRepository.getCreditTitles(detail.person.malId)
      : []
  return {
    ...detail,
    pictureCredit: detail.imageUrl
      ? await findPictureCredit(detail.imageUrl, [
          ...detail.websites,
          ...detail.links,
        ])
      : null,
    awards: toAwards(detail.facts.award ?? [], awards, workHrefs(credits)),
  }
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
    return artistDetailCache.wrapStale(id, () => loadDetail(id))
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
    return artistAnimeCache.wrapStale({ id, ...page }, async () => {
      const [ids, total] = await Promise.all([
        artistAnimeRepository.findAnimeIds(id, page),
        artistAnimeRepository.count(id),
      ])
      return { list: await animeRelatedService.getRelatedCards(ids), total }
    })
  },
}
