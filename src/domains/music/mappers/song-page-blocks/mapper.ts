/**
 * Song page blocks — the item context and the artist card of a song.
 *
 * @module domains/music/mappers/song-page-blocks/mapper
 */
import { buildSongHref } from '@music/mappers/song-details/helpers'
import { ARTIST_THUMB_LIMIT } from './constants'
import { buildArtistMeta, buildSongEyebrow, buildThemeNav } from './helpers'
import type { SongPageBlocks, SongPageBlocksInput } from './types'

/**
 * Builds the props of the song `ItemContext` and the artist `ParentEntityCard`.
 *
 * @remarks Pure. Neighbours walk the anime's themes (openings first); the
 * artist card comes from the staff-backed artist record and lists other
 * songs of the artist as thumbnails. Songs have no description yet.
 * @example
 * const { context, entity } = mapSongPageBlocks(input)
 */
export const mapSongPageBlocks = (
  input: SongPageBlocksInput
): SongPageBlocks => {
  const { musicId, artist, artistHref } = input
  return {
    context: {
      kind: 'song',
      aspect: 'square',
      kicker: `This song · ${buildSongEyebrow(input.typeCode)}`,
      title: input.title,
      imageUrl: input.coverUrl,
      meta: [
        { icon: 'artist' as const, label: input.artistNames },
        { icon: 'tv' as const, label: input.anime?.title ?? '' },
        {
          icon: 'music' as const,
          label: input.versions > 1 ? `${input.versions} versions` : '',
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
            thumbs: input.artistSongs
              .filter(({ id }) => id !== musicId)
              .slice(0, ARTIST_THUMB_LIMIT)
              .map(({ id, title, coverUrl }) => ({
                title,
                href: buildSongHref(id, title),
                imageUrl: coverUrl ?? undefined,
              })),
          }
        : undefined,
  }
}
