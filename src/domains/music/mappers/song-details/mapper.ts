/**
 * View model of the song details page (FIG. 01 of the music page mockup).
 *
 * @module domains/music/mappers/song-details/mapper
 * @remarks
 * Pure: the page route loads the song, its anime, the anime's themes and the
 * artist's songs, and this turns them into the hero lines, the aside rows
 * and the section lists. Rows without data are left out, never shown empty.
 */
import type { EntityInfoRow } from '@components/entity-page'
import { buildArtistMeta } from '@music/mappers/song-page-blocks'
import { ARTIST_THUMB_LIMIT } from '@music/mappers/song-page-blocks/constants'
import {
  buildSongHref,
  getStoreLabel,
  getThemeCode,
  getThemeName,
  sortResolutions,
} from './helpers'
import type { SongDetailsInput, SongDetailsView } from './types'

/** Builds the page's view model. */
export const mapSongDetails = (input: SongDetailsInput): SongDetailsView => {
  const { musicId, details, anime, artist, artistHref, coverFor } = input
  const own = input.themes.find(({ id }) => id === musicId)
  const typeName = getThemeName(details.typeCode, own?.sequence)
  const artists = details.artist.map(({ name }) => name).join(', ')
  const versions = details.versions.map((version) => ({
    label: `V${version.version}`,
    resolutions: sortResolutions(
      version.resolutions.map(({ resolution }) => resolution)
    ),
  }))
  const qualities = sortResolutions(versions.flatMap((v) => v.resolutions))
  const code = own ? getThemeCode(own) : details.typeCode
  const artistSongs = input.artistSongs
    .filter(({ id }) => id !== musicId)
    .map(({ id, title, coverUrl }) => ({
      id,
      title,
      href: buildSongHref(id, title),
      imageUrl: coverUrl ?? coverFor(id),
    }))
  const rows: (EntityInfoRow | false)[] = [
    !!typeName && { label: 'Type', value: typeName },
    !!anime && { label: 'Anime', value: anime.title, href: anime.href },
    !!artists && {
      label: 'Artist',
      value: artists,
      ...(artistHref ? { href: artistHref } : {}),
    },
    !!own?.episodes && { label: 'Episodes', value: own.episodes },
    versions.length > 0 && {
      label: 'Versions',
      value: String(versions.length),
    },
    qualities.length > 0 && {
      label: 'Qualities',
      value: qualities.join(' · '),
    },
  ]
  return {
    kicker: [typeName, anime?.title].filter(Boolean).join(' · ') || 'Song',
    subtitle: artists || undefined,
    stat: typeName
      ? {
          label: 'Theme',
          value: code,
          ...(versions.length > 0 && {
            note: `${versions.length} version${versions.length === 1 ? '' : 's'}`,
          }),
        }
      : undefined,
    info: rows.filter((row): row is EntityInfoRow => row !== false),
    versions,
    themes: input.themes.map((theme) => {
      const title = theme.title?.trim() || 'Untitled'
      const subtitle = theme.artists.map(({ name }) => name).join(', ')
      return {
        id: theme.id,
        title,
        label: getThemeCode(theme),
        ...(subtitle ? { subtitle } : {}),
        href: buildSongHref(theme.id, title),
        imageUrl: coverFor(theme.id),
        isCurrent: theme.id === musicId,
      }
    }),
    artistSongs,
    stores: details.streams.map(({ provider, url }) => ({
      provider,
      label: getStoreLabel(provider),
      url,
    })),
    ...(artist &&
      artistHref && {
        artistEntity: {
          kind: 'artist' as const,
          title: artist.name,
          href: artistHref,
          imageUrl: artist.imageUrl ?? undefined,
          meta: buildArtistMeta(artist),
          synopsis: artist.bio,
          thumbs: artistSongs
            .slice(0, ARTIST_THUMB_LIMIT)
            .map(({ title, href, imageUrl }) => ({ title, href, imageUrl })),
        },
      }),
  }
}
