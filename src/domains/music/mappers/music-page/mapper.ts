/**
 * @module domains/music/mappers/music-page/mapper
 * @remarks Assembles the presentation model of a song page from the rows the
 * page service reads. Pure: no I/O, no clock.
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { buildArtistHref } from '@music/utils/artist-href'
import { buildMusicHref, slugifyMusicTitle } from '@music/utils/music-href'
import {
  formatMusicDuration,
  getThemeBadge,
  getThemeKind,
} from '@music/utils/music-labels'
import { buildPlaylistHref } from '@music/utils/playlist-href'
import { mapAnime, mapAppearance } from './anime'
import { MUSIC_PAGE_COVER_WIDTH, MUSIC_PAGE_STORES } from './constants'
import { buildMusicSeo } from './seo'
import { mapAnimeSongs, mapArtistSongs } from './songs'
import type { MapMusicPageInput } from './input-types'
import type { MusicPageData, MusicPagePlaylist, MusicPageStore } from './types'
import { getResolutionsLabel, mapVersions } from './versions'

const mapStores = (
  streams: MapMusicPageInput['details']['streams']
): MusicPageStore[] =>
  Object.entries(MUSIC_PAGE_STORES).flatMap(([provider, label]) => {
    const stream = streams.find((candidate) => candidate.provider === provider)
    return stream ? [{ provider, label, url: stream.url }] : []
  })

const mapPlaylists = (
  playlists: MapMusicPageInput['playlists']
): MusicPagePlaylist[] =>
  playlists.map(({ id, name, ownerKind, trackCount }) => {
    const href = buildPlaylistHref({ id, title: name })
    const kind = ownerKind === 'system' ? 'Generada' : 'Playlist'
    const unit = trackCount === 1 ? 'tema' : 'temas'
    return {
      id,
      name,
      href,
      caption: `${kind} · ${trackCount} ${unit}`,
    }
  })

/**
 * Maps the rows of a song page to what the page renders.
 *
 * @remarks The theme badge and kind use the number the song has in the first
 * anime. Blocks with nothing to show come back empty or `null` so the page can
 * leave them out.
 * @example
 * ```typescript
 * const page = mapMusicPage({ details, music, anime, lyrics, playCount, … })
 * page.href // '/music/12476/anytime-anywhere'
 * ```
 */
export const mapMusicPage = (input: MapMusicPageInput): MusicPageData => {
  const { details, music, anime: animeRows } = input
  const [firstAnime] = animeRows
  const { typeCode, title } = details
  const sequence = firstAnime?.sequence ?? null
  const versions = mapVersions(details.versions)
  const artist = details.artist.find(({ malId }) => malId > 0)
  const badge = getThemeBadge(typeCode, sequence)
  const duration = formatMusicDuration(music.duration)
  const releaseYear = music.releaseDate
    ? Number(music.releaseDate.slice(0, 4))
    : undefined
  const page = {
    id: music.id,
    title,
    slug: slugifyMusicTitle(title),
    href: buildMusicHref({ id: music.id, title }),
    typeCode,
    kindLabel: getThemeKind(typeCode, sequence),
    ...(badge ? { badge } : {}),
    artists: details.artist.map(({ name, malId }) => ({
      name,
      href: buildArtistHref({ name, malId }),
    })),
    coverUrl: buildMediaUrl({
      entity: 'music',
      type: 'cover',
      entity_id: music.id,
      width: MUSIC_PAGE_COVER_WIDTH,
    }),
    ...(firstAnime
      ? {
          bannerUrl: buildMediaUrl({
            entity: 'anime',
            type: 'banner',
            entity_id: firstAnime.malId,
          }),
        }
      : {}),
    anime: firstAnime ? mapAnime(firstAnime) : null,
    appearances: animeRows.map((row) => mapAppearance(row, typeCode)),
    ...(duration && music.duration
      ? { duration, durationSeconds: music.duration }
      : {}),
    ...(music.album ? { album: music.album } : {}),
    ...(releaseYear && music.releaseDate
      ? { releaseYear, releaseDate: music.releaseDate }
      : {}),
    versions,
    hasVideo: versions.some(({ resolutions }) =>
      resolutions.some(({ hasVideo }) => hasVideo)
    ),
    hasFiles: versions.length > 0,
    resolutionsLabel: getResolutionsLabel(versions),
    stores: mapStores(details.streams),
    lyrics: input.lyrics,
    playCount: input.playCount,
    likeCount: input.like.likeCount,
    isLiked: input.like.isLiked,
    playlists: mapPlaylists(input.playlists),
    artistSongs:
      artist && input.artistSongs
        ? mapArtistSongs(
            artist,
            input.artistSongs.list,
            input.artistSongs.total,
            music.id
          )
        : null,
    animeSongs:
      firstAnime && input.animeThemes
        ? mapAnimeSongs(
            firstAnime.malId,
            firstAnime.title,
            input.animeThemes,
            music.id
          )
        : null,
  }
  return { ...page, seo: buildMusicSeo(page) }
}
