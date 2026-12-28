/**
 * Song page blocks — the item context and the artist card of a song.
 *
 * @module domains/music/mappers/song-page-blocks/mapper
 */
import { formatPartialDate } from '@people/utils/partial-date'
import { buildArtistMeta, buildThemeNav, themeCode } from './helpers'
import { buildArtistRows } from './song-rows'
import { buildThemePath } from './theme-path'
import type { SongPageBlocks, SongPageBlocksInput } from './types'

/**
 * Builds the props of the song `ItemContext` and the artist `ParentEntityCard`.
 *
 * @remarks Pure. Neighbours and the theme path walk the anime's themes (openings first); the
 * artist card comes from the staff-backed artist record, and other songs of
 * the artist become song cards. Songs have no description yet.
 * @example
 * const { context, entity } = mapSongPageBlocks(input)
 */
export const mapSongPageBlocks = (
  input: SongPageBlocksInput
): SongPageBlocks => {
  const { musicId, artist, artistHref } = input
  const current = input.themes.find(({ id }) => id === musicId)
  return {
    artistRows: buildArtistRows(musicId, input.artistSongs),
    themePath: buildThemePath(musicId, input),
    context: {
      kind: 'song',
      aspect: 'square',
      code: current ? themeCode(current) : input.typeCode,
      title: input.title,
      imageUrl: input.coverUrl,
      meta: [
        { icon: 'artist' as const, label: input.artistNames },
        { icon: 'tv' as const, label: input.anime?.title ?? '' },
        {
          icon: 'music' as const,
          label: input.versions > 1 ? `${input.versions} versions` : '',
        },
        { icon: 'book' as const, label: input.album ?? '' },
        {
          icon: 'calendar' as const,
          label: formatPartialDate(input.releaseDate),
        },
      ].filter(({ label }) => label !== ''),
      description: null,
      nav: buildThemeNav(musicId, input.themes, input.coverFor),
    },
    entity:
      artist && artistHref
        ? {
            kind: 'artist',
            title: artist.name,
            href: artistHref,
            imageUrl: artist.imageUrl ?? undefined,
            meta: buildArtistMeta(artist),
            synopsis: artist.bio,
          }
        : undefined,
  }
}
