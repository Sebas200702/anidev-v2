/**
 * @module domains/music/mappers/music-page/songs
 * @remarks Song rows of "Más de …" (songs of the artist) and "Temas de …"
 * (themes of the same anime).
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { buildAnimeTabHref } from '@anime/utils/anime-detail-tab'
import { MUSIC_COVER_WIDTH } from '@music/constants'
import type { MusicCard } from '@music/types/music-card-types'
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'
import { buildArtistHref } from '@music/utils/artist-href'
import { buildMusicHref } from '@music/utils/music-href'
import { getThemeBadge } from '@music/utils/music-labels'
import { getAnimeHref, getAnimeSlug } from './anime'
import {
  MUSIC_PAGE_ANIME_SONGS_LIMIT,
  MUSIC_PAGE_ARTIST_SONGS_LIMIT,
} from './constants'
import type { MusicPageArtist, MusicPageSong, MusicPageSongList } from './types'

const getCoverUrl = (id: number): string =>
  buildMediaUrl({
    entity: 'music',
    type: 'cover',
    entity_id: id,
    width: MUSIC_COVER_WIDTH,
  })

const mapArtists = (
  artists: { name: string; malId: number | null }[]
): MusicPageArtist[] =>
  artists.map(({ name, malId }) => ({
    name,
    href: buildArtistHref({ name, malId }),
  }))

const mapCardToSong = (card: MusicCard, currentId: number): MusicPageSong => {
  const badge = getThemeBadge(card.typeCode, null)
  return {
    id: card.id,
    title: card.title,
    href: buildMusicHref(card),
    coverUrl: card.coverUrl,
    ...(badge ? { badge } : {}),
    artists: mapArtists(card.artists),
    ...(card.anime
      ? {
          animeTitle: card.anime.title,
          animeHref: getAnimeHref(card.anime.malId, card.anime.title),
        }
      : {}),
    isCurrent: card.id === currentId,
  }
}

/**
 * "Más de {artist}": the artist's songs without the current one.
 *
 * @param total - Songs the artist has in the catalog (the current one included,
 * as the "Ver las N canciones" link counts them)
 */
export const mapArtistSongs = (
  artist: { name: string; malId: number },
  list: MusicCard[],
  total: number,
  currentId: number
): MusicPageSongList => ({
  title: `Más de ${artist.name}`,
  total,
  items: list
    .filter(({ id }) => id !== currentId)
    .slice(0, MUSIC_PAGE_ARTIST_SONGS_LIMIT)
    .map((card) => mapCardToSong(card, currentId)),
  viewAllHref: buildArtistHref(artist),
})

/** "Temas de {anime}": the openings and endings of the same anime. */
export const mapAnimeSongs = (
  animeMalId: number,
  animeTitle: string,
  themes: AnimeThemeWithCredits[],
  currentId: number
): MusicPageSongList => ({
  title: `Temas de ${animeTitle}`,
  total: themes.length,
  items: themes.slice(0, MUSIC_PAGE_ANIME_SONGS_LIMIT).map((theme) => {
    const badge = getThemeBadge(theme.type, theme.sequence)
    return {
      id: theme.id,
      title: theme.title ?? 'Unknown Title',
      href: buildMusicHref(theme),
      coverUrl: getCoverUrl(theme.id),
      ...(badge ? { badge } : {}),
      artists: mapArtists(theme.artists),
      isCurrent: theme.id === currentId,
    }
  }),
  viewAllHref: buildAnimeTabHref({
    malId: animeMalId,
    slug: getAnimeSlug(animeTitle),
    tab: 'music',
  }),
})
